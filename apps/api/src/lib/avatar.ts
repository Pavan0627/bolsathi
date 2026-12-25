import { z } from "zod";
import type { Config } from "../config.ts";
import { fetchJson } from "./http.ts";

export type AvatarSession = { sessionId: string; roomUrl: string; roomToken: string; audioUrl: string };
export type AvatarClient = { start: () => Promise<AvatarSession>; stop: (sessionId: string) => Promise<void> };

/** The only avatar LiveAvatar allows in its free sandbox. */
const SANDBOX_AVATAR = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";
const FAILED = "The video teacher could not start.";

const tokenSchema = z.object({ data: z.object({ session_id: z.string(), session_token: z.string() }) });
const startSchema = z.object({
  data: z.object({ livekit_url: z.string(), livekit_client_token: z.string(), ws_url: z.string() }),
});

/** LITE mode: LiveAvatar only draws the face; the voice comes from our own live call. */
export function createAvatarClient(config: Config): AvatarClient | undefined {
  const key = config.LIVEAVATAR_API_KEY;
  const sandbox = config.LIVEAVATAR_SANDBOX;
  const avatarId = sandbox ? SANDBOX_AVATAR : config.LIVEAVATAR_AVATAR_ID;
  if (!key || !avatarId) return undefined;
  const base = `${config.LIVEAVATAR_BASE_URL.replace(/\/+$/, "")}/v1/sessions`;
  const post = (path: string, headers: Record<string, string>, body: object) =>
    fetchJson("avatar", `${base}/${path}`, {
      method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body),
    }, FAILED);

  return {
    async start() {
      const { data: created } = tokenSchema.parse(await post("token", { "x-api-key": key }, {
        mode: "LITE", avatar_id: avatarId, is_sandbox: sandbox, max_session_duration: config.LIVEAVATAR_MAX_SECONDS,
      }));
      const { data } = startSchema.parse(await post("start", { authorization: `Bearer ${created.session_token}` }, {}));
      return { sessionId: created.session_id, roomUrl: data.livekit_url, roomToken: data.livekit_client_token, audioUrl: data.ws_url };
    },
    async stop(sessionId) {
      await post("stop", { "x-api-key": key }, { session_id: sessionId, reason: "USER_CLOSED" });
    },
  };
}
