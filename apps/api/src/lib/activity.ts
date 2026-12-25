import { desc, eq, sql } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { dailyActivity, preferences } from "../db/schema.ts";

/** A longer pause than this counts as a break, not as practice. */
const MAX_GAP_SECONDS = 180;

export function localDay(timezone: string, at = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, dateStyle: "short" }).format(at);
}

export async function recordActivity(db: Database["db"], userId: string) {
  const [row] = await db.select({ timezone: preferences.timezone }).from(preferences)
    .where(eq(preferences.userId, userId));
  await db.insert(dailyActivity).values({ userId, day: localDay(row?.timezone ?? "UTC") })
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.day],
      set: {
        seconds: sql`${dailyActivity.seconds} + case
          when now() - ${dailyActivity.lastAt} <= make_interval(secs => ${MAX_GAP_SECONDS})
          then extract(epoch from now() - ${dailyActivity.lastAt})::int else 0 end`,
        lastAt: sql`now()`,
      },
    });
}

/** Counts back from today, or from yesterday if the learner has not practised yet today. */
export function countStreak(days: string[], today: string) {
  const active = new Set(days);
  const cursor = new Date(`${today}T00:00:00Z`);
  const key = () => cursor.toISOString().slice(0, 10);
  const back = () => cursor.setUTCDate(cursor.getUTCDate() - 1);
  if (!active.has(key())) back();
  let streak = 0;
  while (active.has(key())) {
    streak += 1;
    back();
  }
  return streak;
}

export function activityHistory(db: Database["db"], userId: string) {
  return db.select({ day: dailyActivity.day, seconds: dailyActivity.seconds }).from(dailyActivity)
    .where(eq(dailyActivity.userId, userId)).orderBy(desc(dailyActivity.day));
}
