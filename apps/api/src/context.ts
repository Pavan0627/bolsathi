import type { FastifyInstance, FastifyRequest } from "fastify";
import type { Database } from "./db/client.ts";
import type { AiClient } from "./lib/ai.ts";
import type { AvatarClient } from "./lib/avatar.ts";
import { HttpError } from "./lib/errors.ts";
import type { GoogleClient } from "./lib/google.ts";
import type { LiveClient } from "./lib/live.ts";
import type { Mailer } from "./lib/mailer.ts";

export type Services = {
  db: Database["db"];
  ping: () => Promise<void>;
  /** Each of these is undefined until its settings are filled in. */
  ai: AiClient | undefined;
  live: LiveClient | undefined;
  avatar: AvatarClient | undefined;
  google: GoogleClient | undefined;
  mailer: Mailer | undefined;
  appUrl: string;
  cookieSecure: boolean;
  dailyMessageLimit: number;
  dailyLiveCalls: number;
  trustProxyHops: number;
};

export type SessionUser = { id: string; name: string; email: string };

declare module "fastify" {
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

export type Routes = (app: FastifyInstance, services: Services) => void;

export function currentUser(request: FastifyRequest): SessionUser {
  if (!request.user) throw new HttpError(401, "signed_out", "Please log in.");
  return request.user;
}
