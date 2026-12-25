import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { loadConfig } from "../../src/config.ts";
import { createAiClient } from "../../src/lib/ai.ts";

let status = 200;
let seen: { url?: string; auth?: string; body?: unknown } = {};
const server = createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  seen = { url: request.url, auth: request.headers.authorization, body: JSON.parse(body) };
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify({ choices: [{ message: { content: " Hello! " } }] }));
});
beforeAll(() => new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve)));
afterAll(() => server.close());

const DATABASE_URL = "postgresql://u:p@localhost/db";

test("speaks the OpenAI-compatible protocol and hides provider errors", async () => {
  const { port } = server.address() as AddressInfo;
  const ai = createAiClient(loadConfig({
    DATABASE_URL, AI_BASE_URL: `http://127.0.0.1:${port}/v1/`, AI_MODEL: "m", AI_API_KEY: "secret-key",
  }));
  const messages = [{ role: "user" as const, content: "Hi" }];
  expect(await ai?.(messages)).toBe("Hello!");
  expect(seen).toEqual({ url: "/v1/chat/completions", auth: "Bearer secret-key", body: { model: "m", messages } });
  status = 401;
  await expect(ai?.(messages)).rejects.toMatchObject({ statusCode: 502, code: "ai_unavailable" });
});

test("is off until a key is set; blank values count as unset", () => {
  const provider = { DATABASE_URL, AI_BASE_URL: "http://x/v1", AI_MODEL: "m" };
  expect(createAiClient(loadConfig({ ...provider, AI_API_KEY: "" }))).toBeUndefined();
  expect(createAiClient(loadConfig({ ...provider, AI_API_KEY: "k" }))).toBeDefined();
});
