import type { Config } from "../config.ts";
import { HttpError } from "./errors.ts";
import { fetchJson } from "./http.ts";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type AiClient = (messages: ChatMessage[]) => Promise<string>;

type Completion = { choices?: { message?: { content?: string | null } }[] };
const BUSY = "The tutor is not answering right now. Please try again.";

/** Returns undefined when no provider is configured; everything except the tutor still works. */
export function createAiClient({ AI_BASE_URL, AI_MODEL, AI_API_KEY }: Config): AiClient | undefined {
  if (!AI_BASE_URL || !AI_MODEL || !AI_API_KEY) return undefined;
  const url = `${AI_BASE_URL.replace(/\/+$/, "")}/chat/completions`;
  return async (messages) => {
    const data = (await fetchJson("ai", url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${AI_API_KEY}` },
      body: JSON.stringify({ model: AI_MODEL, messages }),
    }, BUSY, 60_000)) as Completion;
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new HttpError(502, "ai_unavailable", BUSY);
    return content;
  };
}
