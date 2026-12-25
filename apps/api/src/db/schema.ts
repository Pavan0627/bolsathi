import {
  bigint, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid, varchar,
} from "drizzle-orm/pg-core";
import type { Report } from "../lib/tutor.ts";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const userId = () => uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" });

export const languages = pgTable("languages", {
  id: uuid().primaryKey().defaultRandom(),
  code: varchar({ length: 10 }).notNull().unique(),
  name: varchar({ length: 80 }).notNull(),
  nativeName: varchar("native_name", { length: 80 }).notNull(),
  createdAt: createdAt(),
});

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: varchar({ length: 255 }).notNull().unique(),
  name: varchar({ length: 80 }).notNull(),
  /** Empty for people who only use Google login. */
  passwordHash: text("password_hash"),
  googleSub: varchar("google_sub", { length: 255 }).unique(),
  /** Set once the learner has proved they own the email, by a reset link or Google. */
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: createdAt(),
});

/** Only a hash of the cookie token is stored, so a database leak cannot be used to sign in. */
export const sessions = pgTable("sessions", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  userId: userId(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [index().on(t.userId)]);

export const passwordResets = pgTable("password_resets", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  userId: userId(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [index().on(t.userId)]);

export const liveCalls = pgTable("live_calls", {
  id: uuid().primaryKey().defaultRandom(),
  userId: userId(),
  avatarSessionId: varchar("avatar_session_id", { length: 100 }),
  createdAt: createdAt(),
}, (t) => [index().on(t.userId, t.createdAt)]);

export const preferences = pgTable("preferences", {
  userId: userId().primaryKey(),
  nativeLanguage: varchar("native_language", { length: 10 }).notNull().references(() => languages.code),
  level: varchar({ length: 2 }).notNull(),
  goal: varchar({ length: 120 }).notNull(),
  dailyMinutes: integer("daily_minutes").notNull(),
  timezone: varchar({ length: 64 }).notNull(),
});

export const lessonProgress = pgTable("lesson_progress", {
  userId: userId(),
  slug: varchar({ length: 80 }).notNull(),
  bestScore: integer("best_score").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.slug] })]);

export const vocabulary = pgTable("vocabulary", {
  id: uuid().primaryKey().defaultRandom(),
  userId: userId(),
  word: varchar({ length: 120 }).notNull(),
  meaning: text().notNull(),
  box: integer().notNull().default(0),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique().on(t.userId, t.word), index().on(t.userId, t.dueAt)]);

export const conversations = pgTable("conversations", {
  id: uuid().primaryKey().defaultRandom(),
  userId: userId(),
  scenario: varchar({ length: 80 }).notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  report: jsonb().$type<Report>(),
}, (t) => [index().on(t.userId, t.startedAt)]);

export const messages = pgTable("messages", {
  id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: varchar({ length: 10, enum: ["user", "assistant"] }).notNull(),
  content: text().notNull(),
  createdAt: createdAt(),
}, (t) => [index().on(t.conversationId, t.id)]);

export const dailyActivity = pgTable("daily_activity", {
  userId: userId(),
  day: date({ mode: "string" }).notNull(),
  seconds: integer().notNull().default(0),
  lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);
