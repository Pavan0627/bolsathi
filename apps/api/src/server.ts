import { buildApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createDatabase } from "./db/client.ts";
import { createAiClient } from "./lib/ai.ts";
import { createAvatarClient } from "./lib/avatar.ts";
import { createGoogleClient } from "./lib/google.ts";
import { createLiveClient } from "./lib/live.ts";
import { createMailer } from "./lib/mailer.ts";

const config = loadConfig();
const database = createDatabase(config.DATABASE_URL);
const app = await buildApp({
  db: database.db,
  ping: database.ping,
  ai: createAiClient(config),
  live: createLiveClient(config),
  avatar: createAvatarClient(config),
  google: createGoogleClient(config),
  mailer: createMailer(config),
  appUrl: config.APP_URL,
  cookieSecure: config.COOKIE_SECURE,
  dailyMessageLimit: config.AI_DAILY_MESSAGE_LIMIT,
  dailyLiveCalls: config.LIVE_DAILY_CALLS,
  trustProxyHops: config.TRUST_PROXY_HOPS,
}, { logger: true });
app.addHook("onClose", () => database.close());

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ host: config.API_HOST, port: config.API_PORT });
