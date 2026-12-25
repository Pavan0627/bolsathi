import { expect, test } from "vitest";
import { LESSONS } from "../../src/content/lessons.ts";
import { PLACEMENT, placementLevel } from "../../src/content/placement.ts";
import { SCENARIOS } from "../../src/content/scenarios.ts";
import { countStreak, localDay } from "../../src/lib/activity.ts";
import { hashPassword, verifyPassword } from "../../src/lib/password.ts";
import { parseReport, tutorPrompt } from "../../src/lib/tutor.ts";

test("content has unique slugs and every answer points at a real option", () => {
  expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(LESSONS.length);
  expect(new Set(SCENARIOS.map((s) => s.slug)).size).toBe(SCENARIOS.length);
  for (const item of [...PLACEMENT, ...LESSONS.flatMap((l) => l.quiz)]) {
    expect(item.options[item.answer], item.question).toBeDefined();
  }
});

test("placement stops at the first step with a mistake", () => {
  const right = PLACEMENT.map((item) => item.answer);
  expect(placementLevel(right)).toBe("C1");
  expect(placementLevel(right.map(() => -1))).toBe("A1");
  expect(placementLevel(right.map((a, i) => (i === 2 ? -1 : a)))).toBe("A2");
});

test("streak survives until the end of the next day and breaks on a gap", () => {
  expect(countStreak(["2026-03-01", "2026-02-28"], "2026-03-01")).toBe(2);
  expect(countStreak(["2026-02-28", "2026-02-27"], "2026-03-01")).toBe(2);
  expect(countStreak(["2026-02-27"], "2026-03-01")).toBe(0);
});

test("days follow the learner's own timezone", () => {
  expect(localDay("Asia/Kolkata", new Date("2026-01-01T20:00:00Z"))).toBe("2026-01-02");
});

test("passwords are salted and verified", async () => {
  const [a, b] = await Promise.all([hashPassword("correct horse"), hashPassword("correct horse")]);
  expect(a).not.toBe(b);
  expect(await verifyPassword("correct horse", a)).toBe(true);
  expect(await verifyPassword("wrong horse", a)).toBe(false);
});

test("reports accept fenced JSON, reject nonsense and never carry a pronunciation score", () => {
  const body = { grammar: 71.6, vocabulary: 80, fluency: 60, summary: "Good", recommendation: "Past tense", pronunciation: 90 };
  const report = parseReport("```json\n" + JSON.stringify(body) + "\n```");
  expect(report.grammar).toBe(72);
  expect(report).not.toHaveProperty("pronunciation");
  expect(() => parseReport("sorry, no")).toThrow("could not be created");
  expect(() => parseReport(JSON.stringify({ ...body, grammar: 900 }))).toThrow("could not be created");
});

test("the tutor prompt carries the learner's level, language and past mistakes", () => {
  const prompt = tutorPrompt({
    name: "Asha", nativeLanguage: "Marathi", level: "A1", goal: "Work",
    recentMistakes: [{ original: "I go yesterday", corrected: "I went yesterday", explanation: "" }],
  }, SCENARIOS[0]!);
  for (const part of ["Marathi", "A1", "I went yesterday"]) expect(prompt).toContain(part);
});
