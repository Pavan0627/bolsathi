import { createServer as createHttpServer } from "node:http";
import { createServer as createTcpServer, type AddressInfo, type Server } from "node:net";
import { afterAll, beforeEach, expect, test } from "vitest";
import { loadConfig } from "../../src/config.ts";
import { createAvatarClient } from "../../src/lib/avatar.ts";
import { createGoogleClient, readIdToken } from "../../src/lib/google.ts";
import { createLiveClient } from "../../src/lib/live.ts";
import { createMailer } from "../../src/lib/mailer.ts";

type Seen = { path: string | undefined; headers: Record<string, unknown>; body: Record<string, unknown> };
let seen: Seen[] = [];
beforeEach(() => { seen = []; });

const replies: Record<string, object> = {
  "/v1beta/auth_tokens": { name: "auth_tokens/abc" },
  "/v1/sessions/token": { data: { session_id: "s1", session_token: "st" } },
  "/v1/sessions/start": { data: { livekit_url: "wss://room", livekit_client_token: "ct", ws_url: "wss://audio" } },
  "/v1/sessions/stop": { data: null },
};
const http = createHttpServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  seen.push({ path: request.url, headers: request.headers, body: JSON.parse(body) });
  response.end(JSON.stringify(replies[request.url ?? ""]));
});
const servers: Server[] = [];
const listen = (server: Server) => new Promise<number>((resolve) => {
  servers.push(server);
  server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port));
});
const httpUrl = listen(http).then((port) => `http://127.0.0.1:${port}`);
afterAll(() => servers.forEach((server) => server.close()));

const config = (env: Record<string, string>) => loadConfig({ DATABASE_URL: "postgresql://u:p@localhost/db", ...env });

test("live tokens lock the instructions and never expose the real key", async () => {
  const base = await httpUrl;
  const live = createLiveClient(config({ LIVE_BASE_URL: base, AI_BASE_URL: `${base}/v1beta/openai`, AI_API_KEY: "real-key" }));
  const session = await live?.("Teach kindly");
  expect(session?.model).toBe("models/gemini-live-1");
  expect(session?.url).toMatch(/^ws:.*BidiGenerateContentConstrained\?access_token=auth_tokens%2Fabc$/);
  expect(JSON.stringify(session)).not.toContain("real-key");
  expect(seen[0]?.headers["x-goog-api-key"]).toBe("real-key");
  expect(seen[0]?.body).toMatchObject({
    uses: 1, bidiGenerateContentSetup: { systemInstruction: { parts: [{ text: "Teach kindly" }] } },
  });
  expect(createLiveClient(config({ AI_BASE_URL: "https://api.other.com/v1", AI_API_KEY: "k" }))).toBeUndefined();
});

test("avatars start in the free sandbox by default and can be stopped", async () => {
  const avatar = createAvatarClient(config({ LIVEAVATAR_BASE_URL: await httpUrl, LIVEAVATAR_API_KEY: "k" }));
  expect(await avatar?.start()).toEqual({ sessionId: "s1", roomUrl: "wss://room", roomToken: "ct", audioUrl: "wss://audio" });
  await avatar?.stop("s1");
  expect(seen.map((item) => item.path)).toEqual(["/v1/sessions/token", "/v1/sessions/start", "/v1/sessions/stop"]);
  expect(seen[0]?.body).toMatchObject({ mode: "LITE", is_sandbox: true, max_session_duration: 120 });
  expect(seen[1]?.headers.authorization).toBe("Bearer st");
  expect(createAvatarClient(config({ LIVEAVATAR_API_KEY: "k", LIVEAVATAR_SANDBOX: "false" }))).toBeUndefined();
});

test("Google: redirect address and every ID token claim is checked", () => {
  const google = createGoogleClient(config({ APP_URL: "https://bol.example/", GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "s" }));
  const url = new URL(google?.authorizeUrl("st", "no") ?? "");
  expect(url.searchParams.get("redirect_uri")).toBe("https://bol.example/api/v1/auth/google/callback");

  const good = { iss: "https://accounts.google.com", aud: "id", exp: 2000, nonce: "no", sub: "1", email: "A@Example.com", email_verified: true };
  const read = (change: object) => readIdToken(`x.${Buffer.from(JSON.stringify({ ...good, ...change })).toString("base64url")}.y`, "id", "no", 1_000_000);
  expect(read({})).toEqual({ sub: "1", email: "a@example.com", name: "a" });
  for (const bad of [{ iss: "https://evil.example" }, { aud: "other" }, { exp: 999 }, { nonce: "old" }, { email_verified: false }]) {
    expect(() => read(bad), JSON.stringify(bad)).toThrow("Google login did not work");
  }
});

test("emails go out over SMTP", async () => {
  let received = "";
  const port = await listen(createTcpServer((socket) => {
    let inData = false;
    socket.write("220 test\r\n");
    socket.on("data", (chunk) => {
      const text = chunk.toString();
      received += text;
      if (inData) {
        if (text.endsWith("\r\n.\r\n")) { inData = false; socket.write("250 ok\r\n"); }
      } else if (text.startsWith("DATA")) { inData = true; socket.write("354 go\r\n"); }
      else if (text.startsWith("QUIT")) socket.end("221 bye\r\n");
      else socket.write("250 ok\r\n");
    });
  }));
  await createMailer(config({ SMTP_HOST: "127.0.0.1", SMTP_PORT: String(port), EMAIL_FROM: "app@example.com" }))?.("asha@example.com", "Hello", "Body text");
  for (const part of ["RCPT TO:<asha@example.com>", "Subject: Hello", "Body text"]) expect(received).toContain(part);
  expect(createMailer(config({}))).toBeUndefined();
});
