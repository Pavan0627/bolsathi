import { and, asc, count, desc, eq, isNotNull, lte, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { LEVELS, PLACEMENT, placementLevel } from "../content/placement.ts";
import { LESSONS } from "../content/lessons.ts";
import { findScenario } from "../content/scenarios.ts";
import { currentUser, type Routes } from "../context.ts";
import { conversations, languages, lessonProgress, preferences, vocabulary } from "../db/schema.ts";
import { activityHistory, countStreak, localDay } from "../lib/activity.ts";
import { HttpError } from "../lib/errors.ts";

const isTimezone = (value: string) => {
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone: value }));
  } catch {
    return false;
  }
};

const preferencesBody = z.object({
  nativeLanguage: z.string().max(10),
  level: z.enum(LEVELS),
  goal: z.string().trim().min(1).max(120),
  dailyMinutes: z.union([z.literal(15), z.literal(30), z.literal(60)]),
  timezone: z.string().max(64).refine(isTimezone),
});

export const registerProfileRoutes: Routes = (app, { db, ai }) => {
  app.get("/api/v1/languages", () =>
    db.select({ code: languages.code, name: languages.name, nativeName: languages.nativeName })
      .from(languages).where(ne(languages.code, "en")).orderBy(asc(languages.name)));

  app.get("/api/v1/placement", async () => PLACEMENT.map(({ question, options }) => ({ question, options })));

  app.post("/api/v1/placement", async (request) => {
    const { answers } = z.object({ answers: z.array(z.number().int()).length(PLACEMENT.length) }).parse(request.body);
    return { level: placementLevel(answers) };
  });

  app.put("/api/v1/preferences", async (request) => {
    const user = currentUser(request);
    const body = preferencesBody.parse(request.body);
    const [language] = await db.select().from(languages).where(eq(languages.code, body.nativeLanguage));
    if (!language) throw new HttpError(400, "invalid", "Please choose a language from the list.");
    await db.insert(preferences).values({ userId: user.id, ...body })
      .onConflictDoUpdate({ target: preferences.userId, set: body });
    return { ok: true };
  });

  app.get("/api/v1/dashboard", async (request) => {
    const user = currentUser(request);
    const [[settings], history, completed, [words], [due], reports] = await Promise.all([
      db.select().from(preferences).where(eq(preferences.userId, user.id)),
      activityHistory(db, user.id),
      db.select({ slug: lessonProgress.slug }).from(lessonProgress)
        .where(and(eq(lessonProgress.userId, user.id), isNotNull(lessonProgress.completedAt))),
      db.select({ n: count() }).from(vocabulary).where(eq(vocabulary.userId, user.id)),
      db.select({ n: count() }).from(vocabulary)
        .where(and(eq(vocabulary.userId, user.id), lte(vocabulary.dueAt, sql`now()`))),
      db.select({ id: conversations.id, scenario: conversations.scenario, endedAt: conversations.endedAt, report: conversations.report })
        .from(conversations).where(and(eq(conversations.userId, user.id), isNotNull(conversations.report)))
        .orderBy(desc(conversations.endedAt)).limit(10),
    ]);
    if (!settings) throw new HttpError(409, "not_onboarded", "Please finish setting up first.");

    const today = localDay(settings.timezone);
    const done = new Set(completed.map((row) => row.slug));
    const start = LEVELS.indexOf(settings.level as (typeof LEVELS)[number]);
    const next = LESSONS.find((lesson) => LEVELS.indexOf(lesson.level) >= start && !done.has(lesson.slug));
    const week = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(`${today}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() - (6 - i));
      const day = date.toISOString().slice(0, 10);
      return { day, minutes: Math.round((history.find((row) => row.day === day)?.seconds ?? 0) / 60) };
    });

    return {
      name: user.name,
      level: settings.level,
      dailyMinutes: settings.dailyMinutes,
      streak: countStreak(history.map((row) => row.day), today),
      totalMinutes: Math.round(history.reduce((sum, row) => sum + row.seconds, 0) / 60),
      week,
      lessonsCompleted: done.size,
      lessonsTotal: LESSONS.length,
      words: words?.n ?? 0,
      wordsDue: due?.n ?? 0,
      nextLesson: next ? { slug: next.slug, title: next.title, level: next.level } : null,
      tutorReady: Boolean(ai),
      reports: reports.map((row) => ({
        id: row.id,
        title: findScenario(row.scenario)?.title ?? row.scenario,
        endedAt: row.endedAt,
        grammar: row.report?.grammar,
        vocabulary: row.report?.vocabulary,
        fluency: row.report?.fluency,
      })),
    };
  });
};
