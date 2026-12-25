import { and, desc, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { findScenario } from "../content/scenarios.ts";
import type { SessionUser } from "../context.ts";
import type { Database } from "../db/client.ts";
import { conversations, languages, messages, preferences } from "../db/schema.ts";
import { HttpError } from "./errors.ts";

type Db = Database["db"];

/** Always filters by owner, so another learner's conversation looks like it does not exist. */
export async function ownConversation(db: Db, params: unknown, user: SessionUser) {
  const { id } = z.object({ id: z.uuid() }).parse(params);
  const [row] = await db.select().from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, user.id)));
  const scenario = row && findScenario(row.scenario);
  if (!row || !scenario) throw new HttpError(404, "not_found", "This conversation does not exist.");
  return { ...row, scenario };
}

export async function openConversation(db: Db, params: unknown, user: SessionUser) {
  const conversation = await ownConversation(db, params, user);
  if (conversation.endedAt) throw new HttpError(409, "ended", "This conversation has ended. Start a new one.");
  return conversation;
}

export async function recentHistory(db: Db, conversationId: string, limit: number) {
  const rows = await db.select({ role: messages.role, content: messages.content }).from(messages)
    .where(eq(messages.conversationId, conversationId)).orderBy(desc(messages.id)).limit(limit);
  return rows.reverse();
}

export async function loadLearner(db: Db, user: SessionUser) {
  const [settings] = await db.select({ level: preferences.level, goal: preferences.goal, nativeLanguage: languages.name })
    .from(preferences).innerJoin(languages, eq(languages.code, preferences.nativeLanguage))
    .where(eq(preferences.userId, user.id));
  if (!settings) throw new HttpError(409, "not_onboarded", "Please finish setting up first.");
  const past = await db.select({ report: conversations.report }).from(conversations)
    .where(and(eq(conversations.userId, user.id), isNotNull(conversations.report)))
    .orderBy(desc(conversations.endedAt)).limit(3);
  return { ...settings, name: user.name, recentMistakes: past.flatMap((row) => row.report?.mistakes ?? []).slice(0, 5) };
}
