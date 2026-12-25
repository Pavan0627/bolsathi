import { z } from "zod";
import type { Config } from "../config.ts";
import { fetchJson } from "./http.ts";

export type LiveSession = { url: string; model: string };
export type LiveClient = (systemPrompt: string) => Promise<LiveSession>;

/** An audio session lasts at most 15 minutes, so the token does too. */
const CALL_MINUTES = 15;

/**
 * Creates single-use tokens so the browser can stream audio straight to Gemini. The real key never
 * leaves the server, and the token locks the model and the tutor's instructions.
 */
export function createLiveClient(config: Config): LiveClient | undefined {
  const { AI_API_KEY, AI_BASE_URL, LIVE_MODEL } = config;
  const base = config.LIVE_BASE_URL.replace(/\/+$/, "");
  if (!AI_API_KEY || !AI_BASE_URL?.startsWith(base) || !config.LIVE_DAILY_CALLS) return undefined;
  const model = `models/${LIVE_MODEL}`;

  return async (systemPrompt) => {
    const fromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
    const token = await fetchJson("live", `${base}/v1beta/auth_tokens`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": AI_API_KEY },
      body: JSON.stringify({
        uses: 1,
        expireTime: fromNow(CALL_MINUTES),
        newSessionExpireTime: fromNow(1),
        bidiGenerateContentSetup: {
          model,
          generationConfig: { responseModalities: ["AUDIO"] },
          systemInstruction: { parts: [{ text: systemPrompt }] },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      }),
    }, "The live call could not start. Please try again.");
    const { name } = z.object({ name: z.string().min(1) }).parse(token);
    const socket = `${base.replace(/^http/, "ws")}/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained`;
    return { url: `${socket}?access_token=${encodeURIComponent(name)}`, model };
  };
}
