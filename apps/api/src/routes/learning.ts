import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { findLesson, LESSONS } from "../content/lessons.ts";
import { currentUser, type Routes } from "../context.ts";
import { lessonProgress, vocabulary } from "../db/schema.ts";
import { recordActivity } from "../lib/activity.ts";
import { HttpError } from "../lib/errors.ts";

const PASS_PERCENT = 60;
/** Days until a word returns. Each correct answer moves it one step; a miss sends it back to the start. */
const REVIEW_DAYS = [0, 1, 3, 7, 14, 30];

const slugParam = z.object({ slug: z.string().max(80) });

export const registerLearningRoutes: Routes = (app, { db }) => {
  const lessonOr404 = (params: unknown) => {
    const lesson = findLesson(slugParam.parse(params).slug);
    if (!lesson) throw new HttpError(404, "not_found", "This lesson does not exist.");
    return lesson;
  };

  app.get("/api/v1/lessons", async (request) => {
    const user = currentUser(request);
    const progress = await db.select().from(lessonProgress).where(eq(lessonProgress.userId, user.id));
    const bySlug = new Map(progress.map((row) => [row.slug, row]));
    return LESSONS.map(({ slug, level, title, objective }) => ({
      slug, level, title, objective,
      bestScore: bySlug.get(slug)?.bestScore ?? null,
      completed: Boolean(bySlug.get(slug)?.completedAt),
    }));
  });

  app.get("/api/v1/lessons/:slug", async (request) => {
    currentUser(request);
    const lesson = lessonOr404(request.params);
    return { ...lesson, quiz: lesson.quiz.map(({ question, options }) => ({ question, options })) };
  });

  app.post("/api/v1/lessons/:slug/quiz", async (request) => {
    const user = currentUser(request);
    const lesson = lessonOr404(request.params);
    const { answers } = z.object({ answers: z.array(z.number().int()).length(lesson.quiz.length) }).parse(request.body);
    const results = lesson.quiz.map((item, i) => ({ correct: item.answer === answers[i], answer: item.answer }));
    const score = Math.round((results.filter((item) => item.correct).length / results.length) * 100);
    const passed = score >= PASS_PERCENT;

    await db.insert(lessonProgress)
      .values({ userId: user.id, slug: lesson.slug, bestScore: score, completedAt: passed ? new Date() : null })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.slug],
        set: {
          bestScore: sql`greatest(${lessonProgress.bestScore}, excluded.best_score)`,
          completedAt: sql`coalesce(${lessonProgress.completedAt}, excluded.completed_at)`,
        },
      });
    if (passed) {
      await db.insert(vocabulary).values(lesson.vocabulary.map((item) => ({ userId: user.id, ...item })))
        .onConflictDoNothing();
    }
    await recordActivity(db, user.id);
    return { score, passed, results };
  });

  app.get("/api/v1/vocabulary", async (request) => {
    const user = currentUser(request);
    const words = await db.select({
      id: vocabulary.id, word: vocabulary.word, meaning: vocabulary.meaning, box: vocabulary.box,
      due: sql<boolean>`${vocabulary.dueAt} <= now()`,
    }).from(vocabulary).where(eq(vocabulary.userId, user.id)).orderBy(asc(vocabulary.dueAt), asc(vocabulary.word));
    return { words, lastBox: REVIEW_DAYS.length - 1 };
  });

  app.post("/api/v1/vocabulary/:id/review", async (request) => {
    const user = currentUser(request);
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const { known } = z.object({ known: z.boolean() }).parse(request.body);
    const owned = and(eq(vocabulary.id, id), eq(vocabulary.userId, user.id));
    const [word] = await db.select({ box: vocabulary.box }).from(vocabulary).where(owned);
    if (!word) throw new HttpError(404, "not_found", "This word is not in your list.");
    const box = known ? Math.min(word.box + 1, REVIEW_DAYS.length - 1) : 0;
    // The database clock both sets and checks due times, so clock drift cannot hide a word.
    const dueAt = sql`now() + make_interval(days => ${REVIEW_DAYS[box] ?? 0})`;
    await db.update(vocabulary).set({ box, dueAt }).where(owned);
    await recordActivity(db, user.id);
    return { box };
  });
};
