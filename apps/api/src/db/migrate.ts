import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { loadConfig } from "../config.ts";
import { createDatabase } from "./client.ts";
import { seed } from "./seed.ts";

export async function migrateDatabase(url: string) {
  const database = createDatabase(url);
  try {
    await migrate(database.db, {
      migrationsFolder: fileURLToPath(new URL("../../migrations", import.meta.url)),
    });
    await seed(database.db);
  } finally {
    await database.close();
  }
}

if (import.meta.main) {
  await migrateDatabase(loadConfig().DATABASE_URL);
  console.log("Database is up to date.");
}
