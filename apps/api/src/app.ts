import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { and, eq, gt } from "drizzle-orm";
import Fastify, { type FastifyError } from "fastify";
import { ZodError } from "zod";
import type { Services } from "./context.ts";
import { sessions, users } from "./db/schema.ts";
import { HttpError } from "./lib/errors.ts";
import { registerAuthRoutes, SESSION_COOKIE, hashToken } from "./routes/auth.ts";
import { registerHealthRoute } from "./routes/health.ts";
import { registerLearningRoutes } from "./routes/learning.ts";
import { registerLiveRoutes } from "./routes/live.ts";
import { registerProfileRoutes } from "./routes/profile.ts";
import { registerTutorRoutes } from "./routes/tutor.ts";

export async function buildApp(services: Services, { logger = false } = {}) {
  const app = Fastify({
    logger,
    bodyLimit: 64 * 1024,
    trustProxy: (_address, hop) => hop < services.trustProxyHops,
  });
  await app.register(helmet);
  await app.register(cookie);
  await app.register(rateLimit, { max: 300, timeWindow: "1 minute" });

  app.decorateRequest("user", null);
  app.addHook("onRequest", async (request) => {
    // Browsers label cross-site requests; refusing them stops other sites acting as the learner.
    const site = request.headers["sec-fetch-site"];
    if (request.method !== "GET" && site && site !== "same-origin" && site !== "none") {
      throw new HttpError(403, "cross_site", "This request came from another website.");
    }
    const token = request.cookies[SESSION_COOKIE];
    if (!token) return;
    const [user] = await services.db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
    request.user = user ?? null;
  });

  app.setErrorHandler((error: FastifyError | HttpError | ZodError, request, reply) => {
    if (error instanceof ZodError) {
      const field = error.issues[0]?.path.join(".") || "request";
      return reply.code(400).send({ code: "invalid", message: `Please check: ${field}.` });
    }
    if (error instanceof HttpError) {
      return reply.code(error.statusCode).send({ code: error.code, message: error.message });
    }
    if (error.statusCode === 429) {
      return reply.code(429).send({ code: "too_many", message: "Too many attempts. Please wait a little." });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ code: "invalid", message: "That request is not valid." });
    }
    request.log.error(error);
    return reply.code(500).send({ code: "server_error", message: "Something went wrong. Please try again." });
  });

  registerHealthRoute(app, services.ping);
  registerAuthRoutes(app, services);
  registerProfileRoutes(app, services);
  registerLearningRoutes(app, services);
  registerTutorRoutes(app, services);
  registerLiveRoutes(app, services);

  /** Lets the web app hide buttons for features that are not set up. */
  app.get("/api/v1/features", async () => ({
    tutor: Boolean(services.ai), live: Boolean(services.live), video: Boolean(services.live && services.avatar),
    google: Boolean(services.google), email: Boolean(services.mailer),
  }));
  return app;
}
