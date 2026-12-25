import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, or } from "drizzle-orm";
import type { FastifyReply } from "fastify";
import { z } from "zod";
import { currentUser, type Routes } from "../context.ts";
import { passwordResets, preferences, sessions, users } from "../db/schema.ts";
import { HttpError } from "../lib/errors.ts";
import { hashPassword, verifyPassword } from "../lib/password.ts";

export const SESSION_COOKIE = "bolsathi_session";
const SESSION_DAYS = 30;
const RESET_MINUTES = 30;
const OAUTH_COOKIE = "bolsathi_google";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const email = z.string().trim().toLowerCase().max(255).pipe(z.email());
const newPassword = z.string().min(10).max(200);
const credentials = z.object({ email, password: z.string().min(1).max(200) });
const registration = z.object({
  name: z.string().trim().min(1).max(80),
  email,
  password: newPassword,
});
const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Checked when the email is unknown, so response time does not reveal which emails exist.
const decoyHash = hashPassword(randomBytes(16).toString("hex"));

export const registerAuthRoutes: Routes = (app, { db, cookieSecure, google, mailer, appUrl }) => {
  const cookieOptions = { path: "/", httpOnly: true, sameSite: "lax", secure: cookieSecure } as const;
  const limited = { config: { rateLimit: { max: 10, timeWindow: "10 minutes" } } };

  // Addresses can be faked behind some proxies, so guesses against one account are also counted.
  const accountLimit = app.createRateLimit({
    max: 20, timeWindow: "10 minutes",
    keyGenerator: (request) => `login:${credentials.parse(request.body).email}`,
  });

  async function startSession(reply: FastifyReply, userId: string) {
    const token = randomBytes(32).toString("base64url");
    const maxAge = SESSION_DAYS * 24 * 60 * 60;
    await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
    await db.insert(sessions).values({
      tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + maxAge * 1000),
    });
    reply.setCookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge });
  }

  app.post("/api/v1/auth/register", limited, async (request, reply) => {
    const body = registration.parse(request.body);
    const [user] = await db.insert(users)
      .values({ name: body.name, email: body.email, passwordHash: await hashPassword(body.password) })
      .onConflictDoNothing({ target: users.email }).returning({ id: users.id });
    if (!user) throw new HttpError(409, "email_taken", "This email already has an account. Try logging in.");
    await startSession(reply, user.id);
    return reply.code(201).send({ ok: true });
  });

  app.post("/api/v1/auth/login", limited, async (request, reply) => {
    const body = credentials.parse(request.body);
    const attempts = await accountLimit(request);
    if (!attempts.isAllowed && attempts.isExceeded) {
      throw new HttpError(429, "too_many", "Too many attempts. Please wait a little.");
    }
    const [user] = await db.select().from(users).where(eq(users.email, body.email));
    const valid = await verifyPassword(body.password, user?.passwordHash ?? (await decoyHash));
    if (!user || !valid) throw new HttpError(401, "bad_login", "The email or password is not correct.");
    await startSession(reply, user.id);
    return { ok: true };
  });

  const resetLimit = app.createRateLimit({
    max: 3, timeWindow: "1 hour",
    keyGenerator: (request) => `reset:${z.object({ email }).parse(request.body).email}`,
  });

  /** Answers the same way whether or not the account exists. */
  app.post("/api/v1/auth/forgot", limited, async (request) => {
    const body = z.object({ email }).parse(request.body);
    if (!mailer) throw new HttpError(503, "email_not_configured", "Password reset by email is not set up yet.");
    const attempts = await resetLimit(request);
    if (!attempts.isAllowed && attempts.isExceeded) return { ok: true };
    const [user] = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.email, body.email));
    if (user) {
      const token = randomBytes(32).toString("base64url");
      await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
      await db.insert(passwordResets).values({
        tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
      });
      // After "#" the token never reaches server logs. Not awaited, so timing reveals nothing.
      mailer(body.email, "Reset your BolSathi password", `Hello ${user.name},

Open this link to choose a new password:
${appUrl}/reset-password#token=${token}

It works once, for ${RESET_MINUTES} minutes. If you did not ask for this, ignore this email.`)
        .catch((error: unknown) => request.log.error({ code: (error as { code?: string }).code }, "reset email failed"));
    }
    return { ok: true };
  });

  app.post("/api/v1/auth/reset", limited, async (request, reply) => {
    const body = z.object({ token: z.string().min(1).max(100), password: newPassword }).parse(request.body);
    const passwordHash = await hashPassword(body.password);
    const userId = await db.transaction(async (tx) => {
      const [used] = await tx.delete(passwordResets)
        .where(and(eq(passwordResets.tokenHash, hashToken(body.token)), gt(passwordResets.expiresAt, new Date())))
        .returning({ userId: passwordResets.userId });
      if (!used) throw new HttpError(400, "bad_link", "This link has expired or was already used. Please ask for a new one.");
      await tx.update(users).set({ passwordHash, emailVerifiedAt: new Date() }).where(eq(users.id, used.userId));
      await tx.delete(sessions).where(eq(sessions.userId, used.userId)); // Signs out anyone who had the old password.
      return used.userId;
    });
    await startSession(reply, userId);
    return { ok: true };
  });

  const oauthCookie = { ...cookieOptions, path: "/api/v1/auth/google" };

  app.get("/api/v1/auth/google", limited, async (_request, reply) => {
    if (!google) throw new HttpError(503, "google_not_configured", "Google login is not set up yet.");
    const state = randomBytes(24).toString("base64url");
    const nonce = randomBytes(24).toString("base64url");
    reply.setCookie(OAUTH_COOKIE, `${state}.${nonce}`, { ...oauthCookie, maxAge: 600 });
    return reply.redirect(google.authorizeUrl(state, nonce));
  });

  app.get("/api/v1/auth/google/callback", limited, async (request, reply) => {
    const [state = "", nonce = ""] = (request.cookies[OAUTH_COOKIE] ?? "").split(".");
    reply.clearCookie(OAUTH_COOKIE, oauthCookie);
    try {
      const query = z.object({ code: z.string().min(1).max(2000), state: z.string().max(200) }).parse(request.query);
      if (!google || !state || !sameText(state, query.state)) throw new Error("state mismatch");
      const profile = await google.exchange(query.code, nonce);
      const userId = await db.transaction(async (tx) => {
        const matches = await tx.select().from(users).where(or(eq(users.googleSub, profile.sub), eq(users.email, profile.email)));
        const linked = matches.find((user) => user.googleSub === profile.sub);
        if (linked) return linked.id;
        const existing = matches[0];
        if (existing?.googleSub) throw new Error("email belongs to another Google account");
        if (existing) {
          // Anyone could have registered this address without owning it, so an unproven password stops working.
          const unproven = !existing.emailVerifiedAt;
          await tx.update(users).set({ googleSub: profile.sub, emailVerifiedAt: new Date(), ...(unproven && { passwordHash: null }) })
            .where(eq(users.id, existing.id));
          if (unproven) await tx.delete(sessions).where(eq(sessions.userId, existing.id));
          return existing.id;
        }
        const [created] = await tx.insert(users)
          .values({ name: profile.name, email: profile.email, googleSub: profile.sub, emailVerifiedAt: new Date() })
          .returning({ id: users.id });
        if (!created) throw new Error("user was not created");
        return created.id;
      });
      await startSession(reply, userId);
      return await reply.redirect(`${appUrl}/dashboard`);
    } catch (error) {
      request.log.warn({ reason: error instanceof Error ? error.name : "unknown" }, "google login failed");
      return reply.redirect(`${appUrl}/login?error=google`);
    }
  });

  app.post("/api/v1/auth/logout", async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
    reply.clearCookie(SESSION_COOKIE, cookieOptions);
    return { ok: true };
  });

  app.get("/api/v1/me", async (request) => {
    const user = currentUser(request);
    const [row] = await db.select().from(preferences).where(eq(preferences.userId, user.id));
    const [account] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
    return { name: user.name, email: user.email, hasPassword: Boolean(account?.passwordHash), preferences: row ?? null };
  });

  /** Permanently deletes the account; every learner table cascades from users. */
  app.post("/api/v1/me/delete", limited, async (request, reply) => {
    const { id } = currentUser(request);
    const { confirmation } = z.object({ confirmation: z.string().max(255) }).parse(request.body);
    const [user] = await db.select().from(users).where(eq(users.id, id));
    // Google-only accounts have no password, so they confirm by typing their email.
    const confirmed = user && (user.passwordHash
      ? await verifyPassword(confirmation, user.passwordHash)
      : confirmation.trim().toLowerCase() === user.email);
    if (!confirmed) throw new HttpError(403, "not_confirmed", "That does not match. Nothing was deleted.");
    await db.delete(users).where(eq(users.id, id));
    reply.clearCookie(SESSION_COOKIE, cookieOptions);
    return { ok: true };
  });
};
