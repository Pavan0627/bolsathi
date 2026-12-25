import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { users } from "../../src/db/schema.ts";
import { db, googleProfile, inject, learner, PASSWORD, randomIp } from "../learner.ts";

async function googleLogin({ tamper = false } = {}) {
  const headers = { "x-forwarded-for": randomIp() };
  const start = await inject({ method: "GET", url: "/api/v1/auth/google", headers });
  const cookie = String(start.headers["set-cookie"]).split(";")[0] ?? "";
  const state = tamper ? "forged" : new URL(String(start.headers.location)).searchParams.get("state");
  const back = await inject({ method: "GET", url: `/api/v1/auth/google/callback?code=c&state=${state}`, headers: { ...headers, cookie } });
  const session = [back.headers["set-cookie"]].flat().find((item) => item?.startsWith("bolsathi_session="))?.split(";")[0];
  const me = session ? (await inject({ method: "GET", url: "/api/v1/me", headers: { ...headers, cookie: session } })).json() : null;
  return { location: back.headers.location, me, session };
}

test("Google login creates one account, and a forged state is refused", async () => {
  Object.assign(googleProfile, { sub: randomUUID(), email: `${randomUUID()}@example.com` });
  expect(await googleLogin({ tamper: true })).toMatchObject({ location: "http://localhost:3000/login?error=google", me: null });
  const first = await googleLogin();
  expect(first).toMatchObject({ location: "http://localhost:3000/dashboard", me: { email: googleProfile.email, hasPassword: false } });
  await googleLogin();
  expect(await db.select().from(users).where(eq(users.email, googleProfile.email))).toHaveLength(1);
  const remove = (confirmation: string) => inject({
    method: "POST", url: "/api/v1/me/delete", payload: { confirmation }, headers: { cookie: first.session ?? "", "x-forwarded-for": randomIp() },
  });
  expect((await remove("wrong")).statusCode).toBe(403);
  expect((await remove(googleProfile.email)).statusCode).toBe(200);
});

test("Google login locks out someone who registered the owner's email first", async () => {
  const squatter = await learner();
  Object.assign(googleProfile, { sub: randomUUID(), email: squatter.email });
  expect((await googleLogin()).me).toMatchObject({ email: squatter.email });
  expect((await squatter.call("GET", "/me")).status).toBe(401);
  expect((await squatter.call("POST", "/auth/login", { email: squatter.email, password: PASSWORD })).status).toBe(401);
});

test("Google login keeps a password whose owner already proved the email", async () => {
  const user = await learner();
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.email, user.email));
  Object.assign(googleProfile, { sub: randomUUID(), email: user.email });
  await googleLogin();
  expect((await user.call("POST", "/auth/login", { email: user.email, password: PASSWORD })).status).toBe(200);
});
