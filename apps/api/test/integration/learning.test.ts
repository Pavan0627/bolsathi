import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { findLesson } from "../../src/content/lessons.ts";
import { messages, users } from "../../src/db/schema.ts";
import { db, learner, PASSWORD } from "../learner.ts";

test("lessons hide answers, keep the best score and feed vocabulary and the dashboard", async () => {
  const user = await learner();
  const lesson = await user.call("GET", "/lessons/greetings");
  expect(lesson.body.quiz[0]).not.toHaveProperty("answer");
  const right = findLesson("greetings")!.quiz.map((item) => item.answer);
  expect((await user.call("POST", "/lessons/greetings/quiz", { answers: [-1, -1, -1] })).body).toMatchObject({ score: 0, passed: false });
  expect((await user.call("GET", "/vocabulary")).body.words).toHaveLength(0);
  expect((await user.call("POST", "/lessons/greetings/quiz", { answers: right })).body).toMatchObject({ score: 100, passed: true });
  await user.call("POST", "/lessons/greetings/quiz", { answers: [-1, -1, -1] });
  const listed = (await user.call("GET", "/lessons")).body.find((item: { slug: string }) => item.slug === "greetings");
  expect(listed).toMatchObject({ bestScore: 100, completed: true });

  const [word] = (await user.call("GET", "/vocabulary")).body.words;
  expect(word.due).toBe(true);
  expect((await user.call("POST", `/vocabulary/${word.id}/review`, { known: true })).body.box).toBe(1);
  expect((await user.call("GET", "/dashboard")).body).toMatchObject({
    streak: 1, lessonsCompleted: 1, words: 3, wordsDue: 2, nextLesson: { slug: "introducing-yourself" }, tutorReady: true,
  });
});

test("one learner can never reach another learner's data", async () => {
  const [owner, other] = await Promise.all([learner(), learner()]);
  const { id } = (await owner.call("POST", "/conversations", { scenario: "free-talk" })).body;
  await owner.call("POST", "/lessons/greetings/quiz", { answers: findLesson("greetings")!.quiz.map((q) => q.answer) });
  const [word] = (await owner.call("GET", "/vocabulary")).body.words;
  const results = await Promise.all([
    other.call("GET", `/conversations/${id}`),
    other.call("POST", `/conversations/${id}/messages`, { content: "Hi" }),
    other.call("POST", `/conversations/${id}/end`),
    other.call("DELETE", `/conversations/${id}`),
    other.call("POST", `/vocabulary/${word.id}/review`, { known: true }),
  ]);
  expect(results.map((r) => r.status)).toEqual([404, 404, 404, 404, 404]);
  expect((await other.call("GET", "/conversations")).body).toEqual([]);
});

test("deleting an account needs the password and removes everything", async () => {
  const user = await learner();
  const { id } = (await user.call("POST", "/conversations", { scenario: "free-talk" })).body;
  expect((await user.call("POST", "/me/delete", { confirmation: "nope" })).status).toBe(403);
  expect((await user.call("POST", "/me/delete", { confirmation: PASSWORD })).status).toBe(200);
  expect(await db.select().from(users).where(eq(users.email, user.email))).toEqual([]);
  expect(await db.select().from(messages).where(eq(messages.conversationId, id))).toEqual([]);
});
