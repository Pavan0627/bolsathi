import { and, asc, count, desc, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { findScenario, SCENARIOS } from "../content/scenarios.ts";
import { currentUser, type Routes, type SessionUser } from "../context.ts";
import { conversations, messages, vocabulary } from "../db/schema.ts";
import { recordActivity } from "../lib/activity.ts";
import { loadLearner, openConversation, ownConversation, recentHistory } from "../lib/conversations.ts";
import { HttpError } from "../lib/errors.ts";
import { parseReport, reportMessages, tutorPrompt } from "../lib/tutor.ts";

const HISTORY_FOR_REPLY = 30;
const HISTORY_FOR_REPORT = 100;

export const registerTutorRoutes: Routes = (app, { db, ai, dailyMessageLimit }) => {
  const perLearner = {
    config: { rateLimit: { max: 20, timeWindow: "1 minute", hook: "preHandler" as const, keyGenerator: (request: { user: SessionUser | null; ip: string }) => request.user?.id ?? request.ip } },
  };

  const requireAi = () => {
    if (!ai) throw new HttpError(503, "ai_not_configured", "The tutor needs an AI key. See the README to add one.");
    return ai;
  };

  app.get("/api/v1/scenarios", async () =>
    SCENARIOS.map(({ slug, title, level, objective }) => ({ slug, title, level, objective })));

  app.get("/api/v1/conversations", async (request) => {
    const user = currentUser(request);
    const rows = await db.select().from(conversations).where(eq(conversations.userId, user.id))
      .orderBy(desc(conversations.startedAt)).limit(50);
    return rows.map((row) => ({
      id: row.id, title: findScenario(row.scenario)?.title ?? row.scenario, startedAt: row.startedAt, ended: Boolean(row.endedAt),
    }));
  });

  app.post("/api/v1/conversations", perLearner, async (request, reply) => {
    const user = currentUser(request);
    requireAi();
    const scenario = findScenario(z.object({ scenario: z.string().max(80) }).parse(request.body).scenario);
    if (!scenario) throw new HttpError(404, "not_found", "This scenario does not exist.");
    await loadLearner(db, user);
    const id = await db.transaction(async (tx) => {
      const [row] = await tx.insert(conversations).values({ userId: user.id, scenario: scenario.slug }).returning({ id: conversations.id });
      if (!row) throw new Error("conversation was not created");
      await tx.insert(messages).values({ conversationId: row.id, role: "assistant", content: scenario.opener });
      return row.id;
    });
    await recordActivity(db, user.id);
    return reply.code(201).send({ id });
  });

  app.get("/api/v1/conversations/:id", async (request) => {
    const conversation = await ownConversation(db, request.params, currentUser(request));
    const rows = await db.select({ id: messages.id, role: messages.role, content: messages.content }).from(messages)
      .where(eq(messages.conversationId, conversation.id)).orderBy(asc(messages.id));
    return {
      id: conversation.id, title: conversation.scenario.title, objective: conversation.scenario.objective,
      ended: Boolean(conversation.endedAt), report: conversation.report, messages: rows,
    };
  });

  app.post("/api/v1/conversations/:id/messages", perLearner, async (request) => {
    const user = currentUser(request);
    const { content } = z.object({ content: z.string().trim().min(1).max(2000) }).parse(request.body);
    const complete = requireAi();
    const conversation = await openConversation(db, request.params, user);

    const [used] = await db.select({ n: count() }).from(messages)
      .innerJoin(conversations, eq(conversations.id, messages.conversationId))
      .where(and(eq(conversations.userId, user.id), eq(messages.role, "user"), gt(messages.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))));
    if ((used?.n ?? 0) >= dailyMessageLimit) {
      throw new HttpError(429, "daily_limit", "You have reached today's practice limit. Well done! Come back tomorrow.");
    }

    const [learner, history] = await Promise.all([loadLearner(db, user), recentHistory(db, conversation.id, HISTORY_FOR_REPLY)]);
    const answer = await complete([
      { role: "system", content: tutorPrompt(learner, conversation.scenario) },
      ...history,
      { role: "user", content },
    ]);
    // Saved together, after the reply arrives, so a failed call leaves nothing half-finished.
    const saved = await db.insert(messages).values([
      { conversationId: conversation.id, role: "user", content },
      { conversationId: conversation.id, role: "assistant", content: answer },
    ]).returning({ id: messages.id, role: messages.role, content: messages.content });
    await recordActivity(db, user.id);
    return { messages: saved };
  });

  app.post("/api/v1/conversations/:id/end", perLearner, async (request) => {
    const user = currentUser(request);
    const conversation = await ownConversation(db, request.params, user);
    if (conversation.endedAt) return { report: conversation.report };
    const transcript = await recentHistory(db, conversation.id, HISTORY_FOR_REPORT);
    const spoke = transcript.some((message) => message.role === "user");
    const report = spoke
      ? parseReport(await requireAi()(reportMessages(await loadLearner(db, user), transcript)))
      : null;
    await db.transaction(async (tx) => {
      const closed = await tx.update(conversations).set({ endedAt: new Date(), report })
        .where(and(eq(conversations.id, conversation.id), isNull(conversations.endedAt))).returning({ id: conversations.id });
      if (closed.length && report?.newWords.length) {
        await tx.insert(vocabulary).values(report.newWords.map((item) => ({ userId: user.id, ...item }))).onConflictDoNothing();
      }
    });
    await recordActivity(db, user.id);
    return { report };
  });

  app.delete("/api/v1/conversations/:id", async (request) => {
    const conversation = await ownConversation(db, request.params, currentUser(request));
    await db.delete(conversations).where(eq(conversations.id, conversation.id));
    return { ok: true };
  });
};
