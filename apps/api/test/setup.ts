import postgres from "postgres";
import { migrateDatabase } from "../src/db/migrate.ts";

/** Tests use their own database, so they never touch your learning data. */
export default async function setup() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  const name = `${url.pathname.slice(1)}_test`;
  const admin = postgres(url.href, { max: 1 });
  const existing = await admin`select 1 from pg_database where datname = ${name}`;
  if (!existing.length) await admin`create database ${admin(name)}`;
  await admin.end();
  url.pathname = `/${name}`;
  process.env.TEST_DATABASE_URL = url.href;
  await migrateDatabase(url.href);
}
