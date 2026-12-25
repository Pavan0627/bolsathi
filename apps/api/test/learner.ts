import { randomInt, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, expect } from "vitest";
import { buildApp } from "../src/app.ts";
import type { AiClient, ChatMessage } from "../src/lib/ai.ts";
import { HttpError } from "../src/lib/errors.ts";
import { testServices } from "./services.ts";

export const PASSWORD = "a long password";
export const REPORT = {
  grammar: 70, vocabulary: 65, fluency: 60, summary: "Good effort.",
  mistakes: [{ original: "I go yesterday", corrected: "I went yesterday", explanation: "Past" }],
  newWords: [{ word: "confident", meaning: "sure of yourself" }], recommendation: "Past tense",
};

/** A stand-in AI provider that records calls and can be told to fail. */
export const fakeAi = { calls: [] as ChatMessage[][], fails: false };
const ai: AiClient = async (input) => {
  fakeAi.calls.push(input);
  if (fakeAi.fails) throw new HttpError(502, "ai_unavailable", "down");
  return input[0]?.content.startsWith("You assess") ? JSON.stringify(REPORT) : "Well done! What next?";
};

/** Emails sent, prompts given to live calls, and avatar sessions stopped during one test. */
export const outbox: { to: string; text: string }[] = [];
export const livePrompts: string[] = [];
export const stoppedAvatars: string[] = [];
export const googleProfile = { sub: "", email: "", name: "Asha" };

const { services, database } = testServices(process.env.TEST_DATABASE_URL ?? "", {
  ai,
  dailyMessageLimit: 3,
  mailer: async (to, _subject, text) => void outbox.push({ to, text }),
  live: async (prompt) => {
    livePrompts.push(prompt);
    return { url: "wss://live.example/?access_token=short", model: "models/m" };
  },
  avatar: {
    start: async () => ({ sessionId: "avatar-1", roomUrl: "wss://room", roomToken: "t", audioUrl: "wss://audio" }),
    stop: async (id) => void stoppedAvatars.push(id),
  },
  google: {
    authorizeUrl: (state, nonce) => `https://google.example/?state=${state}&nonce=${nonce}`,
    exchange: async () => ({ ...googleProfile }),
  },
});
export const db = database.db;
let app: FastifyInstance;
beforeAll(async () => { app = await buildApp(services); });
export const inject: FastifyInstance["inject"] = ((options: never) => app.inject(options)) as never;
export const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
beforeEach(() => { fakeAi.calls = []; fakeAi.fails = false; outbox.length = livePrompts.length = stoppedAvatars.length = 0; });
afterAll(async () => { await app.close(); await database.close(); });

/** Each learner gets their own address so rate limits do not leak between tests. */
export async function learner({ onboard = true } = {}) {
  const email = `${randomUUID()}@example.com`;
  const ip = randomIp();
  let cookie = "";
  const call = async (method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: object, headers = {}) => {
    const response = await app.inject({
      method, url: `/api/v1${path}`, ...(body && { payload: body }),
      headers: { cookie, "x-forwarded-for": ip, ...headers },
    });
    return { status: response.statusCode, body: response.json(), response };
  };
  const registered = await call("POST", "/auth/register", { name: "Asha", email, password: PASSWORD });
  expect(registered.status).toBe(201);
  const setCookie = String(registered.response.headers["set-cookie"]);
  cookie = setCookie.split(";")[0] ?? "";
  if (onboard) {
    const saved = await call("PUT", "/preferences", { nativeLanguage: "mr", level: "A1", goal: "Work", dailyMinutes: 30, timezone: "Asia/Kolkata" });
    expect(saved.status).toBe(200);
  }
  return { email, call, setCookie };
}
