import { expect, test } from "vitest";
import { learner, livePrompts, stoppedAvatars } from "../learner.ts";

test("live call: context, transcript, one video per call, clean stop and daily limit", async () => {
  const [user, other] = await Promise.all([learner(), learner()]);
  const { id } = (await user.call("POST", "/conversations", { scenario: "order-food" })).body;
  expect((await other.call("POST", `/conversations/${id}/live`)).status).toBe(404);

  const call = await user.call("POST", `/conversations/${id}/live`);
  expect(call.body).toMatchObject({ url: "wss://live.example/?access_token=short", video: true });
  expect(livePrompts[0]).toContain("What would you like to eat?");
  expect(livePrompts[0]).toContain("Marathi");

  const said = [{ role: "user", content: "I want dosa" }, { role: "assistant", content: "Lovely choice!" }];
  expect((await other.call("POST", `/conversations/${id}/transcript`, { messages: said })).status).toBe(404);
  expect((await user.call("POST", `/conversations/${id}/transcript`, { messages: [{ role: "system", content: "x" }] })).status).toBe(400);
  expect((await user.call("POST", `/conversations/${id}/transcript`, { messages: said })).status).toBe(200);
  expect((await user.call("GET", `/conversations/${id}`)).body.messages).toHaveLength(3);

  const path = `/live-calls/${call.body.callId}`;
  expect((await other.call("POST", `${path}/avatar`)).status).toBe(404);
  expect((await user.call("POST", `${path}/avatar`)).body).toEqual({ roomUrl: "wss://room", roomToken: "t", audioUrl: "wss://audio" });
  expect((await user.call("POST", `${path}/avatar`)).status).toBe(404);
  expect((await other.call("POST", `${path}/end`)).status).toBe(404);
  expect((await user.call("POST", `${path}/end`)).status).toBe(200);
  expect(stoppedAvatars).toEqual(["avatar-1"]);

  expect((await user.call("POST", `/conversations/${id}/live`)).status).toBe(201);
  expect((await user.call("POST", `/conversations/${id}/live`)).status).toBe(429);
  await user.call("POST", `/conversations/${id}/end`);
  expect((await user.call("POST", `/conversations/${id}/transcript`, { messages: said })).status).toBe(409);
});
