import { and, count, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { currentUser, type Routes } from "../context.ts";
import { liveCalls, messages } from "../db/schema.ts";
import { recordActivity } from "../lib/activity.ts";
import { loadLearner, openConversation, recentHistory } from "../lib/conversations.ts";
import { HttpError } from "../lib/errors.ts";
import { livePrompt } from "../lib/tutor.ts";

const HISTORY = 20;

const transcriptBody = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(4000),
  })).min(1).max(20),
});

export const registerLiveRoutes: Routes = (app, { db, live, avatar, dailyLiveCalls }) => {
  const limited = { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } };

  app.post("/api/v1/conversations/:id/live", limited, async (request, reply) => {
    const user = currentUser(request);
    if (!live) throw new HttpError(503, "live_not_configured", "Live calls need a Gemini key. See docs/features.md.");
    const conversation = await openConversation(db, request.params, user);
    const [learner, history, [used]] = await Promise.all([
      loadLearner(db, user),
      recentHistory(db, conversation.id, HISTORY),
      db.select({ n: count() }).from(liveCalls)
        .where(and(eq(liveCalls.userId, user.id), gt(liveCalls.createdAt, sql`now() - interval '1 day'`))),
    ]);
    if ((used?.n ?? 0) >= dailyLiveCalls) {
      throw new HttpError(429, "daily_limit", "You have used today's live calls. You can still speak turn by turn.");
    }
    const session = await live(livePrompt(learner, conversation.scenario, history));
    const [call] = await db.insert(liveCalls).values({ userId: user.id }).returning({ id: liveCalls.id });
    return reply.code(201).send({ ...session, callId: call?.id, video: Boolean(avatar) });
  });

  /** The live call runs between the browser and Gemini, so the browser reports what was said. */
  app.post("/api/v1/conversations/:id/transcript", { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } }, async (request) => {
    const user = currentUser(request);
    const body = transcriptBody.parse(request.body);
    const conversation = await openConversation(db, request.params, user);
    const saved = await db.insert(messages)
      .values(body.messages.map((message) => ({ conversationId: conversation.id, ...message })))
      .returning({ id: messages.id, role: messages.role, content: messages.content });
    await recordActivity(db, user.id);
    return { messages: saved };
  });

  const callParam = z.object({ callId: z.uuid() });

  /** One video session per live call, so the daily call limit also caps the video cost. */
  app.post("/api/v1/live-calls/:callId/avatar", limited, async (request, reply) => {
    const user = currentUser(request);
    if (!avatar) throw new HttpError(503, "avatar_not_configured", "The video teacher is not set up. See docs/features.md.");
    const { callId } = callParam.parse(request.params);
    const mine = and(eq(liveCalls.id, callId), eq(liveCalls.userId, user.id));
    const [claimed] = await db.update(liveCalls).set({ avatarSessionId: "starting" })
      .where(and(mine, isNull(liveCalls.avatarSessionId))).returning({ id: liveCalls.id });
    if (!claimed) throw new HttpError(404, "not_found", "This call does not exist or already has video.");
    const session = await avatar.start();
    await db.update(liveCalls).set({ avatarSessionId: session.sessionId }).where(mine);
    return reply.code(201).send({ roomUrl: session.roomUrl, roomToken: session.roomToken, audioUrl: session.audioUrl });
  });

  app.post("/api/v1/live-calls/:callId/end", limited, async (request) => {
    const user = currentUser(request);
    const { callId } = callParam.parse(request.params);
    const [call] = await db.select().from(liveCalls).where(and(eq(liveCalls.id, callId), eq(liveCalls.userId, user.id)));
    if (!call) throw new HttpError(404, "not_found", "This call does not exist.");
    if (avatar && call.avatarSessionId && call.avatarSessionId !== "starting") await avatar.stop(call.avatarSessionId);
    return { ok: true };
  });
};
