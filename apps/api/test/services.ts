import type { Services } from "../src/context.ts";
import { createDatabase } from "../src/db/client.ts";

export function testServices(url: string, overrides: Partial<Services> = {}) {
  const database = createDatabase(url);
  const services: Services = {
    db: database.db, ping: database.ping, ai: undefined,
    live: undefined, avatar: undefined, google: undefined, mailer: undefined, appUrl: "http://localhost:3000", dailyLiveCalls: 2,
    cookieSecure: true, dailyMessageLimit: 100, trustProxyHops: 1, ...overrides,
  };
  return { services, database };
}
