import type { FastifyInstance } from "fastify";

export function registerHealthRoute(app: FastifyInstance, ping: () => Promise<void>) {
  app.get("/health", async (request, reply) => {
    try {
      await ping();
      return { status: "ok", database: "up" };
    } catch (error) {
      request.log.error(error, "database health check failed");
      return reply.code(503).send({ status: "error", database: "down" });
    }
  });
}
