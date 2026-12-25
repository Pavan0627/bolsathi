import { expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";
import { testServices } from "../services.ts";

async function health(ping: () => Promise<void>) {
  // The URL is never contacted: connections open lazily and ping is replaced.
  const app = await buildApp(testServices("postgresql://x:x@127.0.0.1:1/x", { ping }).services);
  return app.inject("/health");
}

test("GET /health is 200 when the database answers", async () => {
  const response = await health(async () => {});
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: "ok", database: "up" });
});

test("GET /health is 503 and leaks no detail when the database is down", async () => {
  const response = await health(async () => {
    throw new Error("secret connection detail");
  });
  expect(response.statusCode).toBe(503);
  expect(response.json()).toEqual({ status: "error", database: "down" });
});
