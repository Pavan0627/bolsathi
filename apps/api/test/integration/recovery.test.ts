import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { passwordResets } from "../../src/db/schema.ts";
import { db, learner, outbox, PASSWORD } from "../learner.ts";

const resetToken = () => /#token=(\S+)/.exec(outbox.at(-1)?.text ?? "")?.[1] ?? "";

test("password reset: emailed link works once, replaces the password and signs out old sessions", async () => {
  const user = await learner();
  expect((await user.call("POST", "/auth/forgot", { email: user.email })).status).toBe(200);
  expect(outbox).toHaveLength(1);
  expect(outbox[0]?.to).toBe(user.email);
  const token = resetToken();
  expect(outbox[0]?.text).toContain("http://localhost:3000/reset-password#token=");
  expect((await db.select().from(passwordResets)).some((row) => row.tokenHash === token)).toBe(false);

  expect((await user.call("POST", "/auth/reset", { token, password: "short" })).status).toBe(400);
  expect((await user.call("POST", "/auth/reset", { token, password: "a brand new password" })).status).toBe(200);
  expect((await user.call("GET", "/me")).status).toBe(401);
  expect((await user.call("POST", "/auth/reset", { token, password: "another new password" })).body.code).toBe("bad_link");
  expect((await user.call("POST", "/auth/login", { email: user.email, password: PASSWORD })).status).toBe(401);
  expect((await user.call("POST", "/auth/login", { email: user.email, password: "a brand new password" })).status).toBe(200);
});

test("password reset: unknown emails look the same, links expire and emails are limited", async () => {
  const user = await learner();
  const unknown = await user.call("POST", "/auth/forgot", { email: `${randomUUID()}@example.com` });
  expect(unknown.body).toEqual({ ok: true });
  expect(outbox).toHaveLength(0);
  for (let i = 0; i < 5; i += 1) await user.call("POST", "/auth/forgot", { email: user.email });
  expect(outbox).toHaveLength(3);
  const token = resetToken();
  await db.update(passwordResets).set({ expiresAt: new Date(Date.now() - 1000) });
  expect((await user.call("POST", "/auth/reset", { token, password: "a brand new password" })).body.code).toBe("bad_link");
});
