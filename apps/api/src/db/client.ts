import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export function createDatabase(url: string) {
  const sql = postgres(url, { max: 10, connect_timeout: 5, onnotice: () => {} });
  return {
    db: drizzle(sql, { schema }),
    ping: async () => {
      await sql`select 1`;
    },
    close: () => sql.end({ timeout: 5 }),
  };
}

export type Database = ReturnType<typeof createDatabase>;
