import { expect, test } from "vitest";
import { fakeAi, learner, REPORT } from "../learner.ts";

test("tutor: chat, provider failure, report, vocabulary and closing", async () => {
  const user = await learner();
  const { id } = (await user.call("POST", "/conversations", { scenario: "free-talk" })).body;
  const sent = await user.call("POST", `/conversations/${id}/messages`, { content: "I go yesterday" });
  expect(sent.body.messages.map((m: { role: string }) => m.role)).toEqual(["user", "assistant"]);
  expect(fakeAi.calls[0]?.map((m) => m.role)).toEqual(["system", "assistant", "user"]);
  expect(fakeAi.calls[0]?.[0]?.content).toContain("Marathi");

  fakeAi.fails = true;
  expect((await user.call("POST", `/conversations/${id}/messages`, { content: "Hello?" })).status).toBe(502);
  fakeAi.fails = false;
  expect((await user.call("GET", `/conversations/${id}`)).body.messages).toHaveLength(3);

  expect((await user.call("POST", `/conversations/${id}/end`)).body.report).toEqual(REPORT);
  expect((await user.call("POST", `/conversations/${id}/messages`, { content: "More" })).status).toBe(409);
  expect((await user.call("GET", "/vocabulary")).body.words[0].word).toBe("confident");
  const next = (await user.call("POST", "/conversations", { scenario: "free-talk" })).body;
  await user.call("POST", `/conversations/${next.id}/messages`, { content: "Hi" });
  expect(fakeAi.calls.at(-1)?.[0]?.content).toContain("I went yesterday");
});

test("tutor enforces the daily limit", async () => {
  const user = await learner();
  const { id } = (await user.call("POST", "/conversations", { scenario: "free-talk" })).body;
  const codes = [];
  for (let i = 0; i < 4; i += 1) codes.push((await user.call("POST", `/conversations/${id}/messages`, { content: "Hi" })).status);
  expect(codes).toEqual([200, 200, 200, 429]);
});
