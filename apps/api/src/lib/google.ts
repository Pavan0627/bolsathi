import { z } from "zod";
import type { Config } from "../config.ts";
import { HttpError } from "./errors.ts";
import { fetchJson } from "./http.ts";

export type GoogleProfile = { sub: string; email: string; name: string };
export type GoogleClient = {
  authorizeUrl: (state: string, nonce: string) => string;
  exchange: (code: string, nonce: string) => Promise<GoogleProfile>;
};

const claimsSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  exp: z.number(),
  nonce: z.string(),
  sub: z.string().min(1).max(255),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  email_verified: z.union([z.literal(true), z.literal("true")]),
  name: z.string().optional(),
});

const rejected = () => new HttpError(401, "google_failed", "Google login did not work. Please try again.");

/**
 * The ID token comes straight from Google over HTTPS in exchange for our secret, so Google's guide
 * allows skipping the signature check. Its claims still have to match.
 */
export function readIdToken(idToken: string, clientId: string, nonce: string, now = Date.now()): GoogleProfile {
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    throw rejected();
  }
  const result = claimsSchema.safeParse(payload);
  if (!result.success) throw rejected();
  const claims = result.data;
  if (claims.aud !== clientId || claims.nonce !== nonce || claims.exp * 1000 <= now) throw rejected();
  return { sub: claims.sub, email: claims.email, name: (claims.name?.trim() || claims.email.split("@")[0] || "Learner").slice(0, 80) };
}

export function createGoogleClient(config: Config): GoogleClient | undefined {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = config;
  if (!clientId || !clientSecret) return undefined;
  const redirectUri = `${config.APP_URL}/api/v1/auth/google/callback`;
  return {
    authorizeUrl: (state, nonce) => `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: clientId, redirect_uri: redirectUri, response_type: "code",
      scope: "openid email profile", state, nonce, prompt: "select_account",
    })}`,
    async exchange(code, nonce) {
      const data = await fetchJson("google", "https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({
          code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code",
        }),
      }, "Google login did not work. Please try again.");
      return readIdToken(z.object({ id_token: z.string() }).parse(data).id_token, clientId, nonce);
    },
  };
}
