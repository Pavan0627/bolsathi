import { expect, test } from "vitest";
import { languages } from "../../src/db/schema.ts";
import { seed } from "../../src/db/seed.ts";
import { db, learner, PASSWORD } from "../learner.ts";

test("seeding twice creates no duplicates and keeps native scripts intact", async () => {
  const before = await db.select().from(languages);
  await seed(db);
  const after = await db.select().from(languages);
  expect(after).toHaveLength(before.length);
  expect(after.find((language) => language.code === "mr")?.nativeName).toBe("मराठी");
});

test("accounts: secure cookie, duplicate email, wrong password, logout", async () => {
  const user = await learner();
  for (const flag of ["HttpOnly", "Secure", "SameSite=Lax"]) expect(user.setCookie).toContain(flag);
  expect((await user.call("GET", "/me")).body).toMatchObject({ email: user.email, preferences: { nativeLanguage: "mr" } });
  expect((await user.call("POST", "/auth/register", { name: "B", email: user.email.toUpperCase(), password: PASSWORD })).status).toBe(409);
  expect((await user.call("POST", "/auth/login", { email: user.email, password: "wrong password" })).status).toBe(401);
  expect((await user.call("POST", "/auth/login", { email: user.email, password: PASSWORD })).status).toBe(200);
  expect((await user.call("POST", "/auth/logout")).status).toBe(200);
  expect((await user.call("GET", "/me")).status).toBe(401);
});

test("rejects weak passwords, bad settings, cross-site requests and login floods", async () => {
  const user = await learner({ onboard: false });
  expect((await user.call("GET", "/dashboard")).body.code).toBe("not_onboarded");
  expect((await user.call("POST", "/auth/register", { name: "B", email: "b@example.com", password: "short" })).status).toBe(400);
  const settings = { nativeLanguage: "mr", level: "A1", goal: "Work", dailyMinutes: 30 };
  expect((await user.call("PUT", "/preferences", { ...settings, timezone: "Mars/Base" })).status).toBe(400);
  expect((await user.call("PUT", "/preferences", { ...settings, nativeLanguage: "xx", timezone: "UTC" })).status).toBe(400);
  expect((await user.call("POST", "/auth/logout", undefined, { "sec-fetch-site": "cross-site" })).status).toBe(403);
  const attempts = [];
  for (let i = 0; i < 11; i += 1) attempts.push((await user.call("POST", "/auth/login", {})).status);
  expect(attempts.at(-1)).toBe(429);
});

test("password guessing is stopped even when every request claims a new address", async () => {
  const user = await learner({ onboard: false });
  const statuses = [];
  for (let i = 0; i < 21; i += 1) {
    statuses.push((await user.call("POST", "/auth/login", { email: user.email, password: "wrong" }, { "x-forwarded-for": `172.16.0.${i}` })).status);
  }
  expect(statuses.slice(0, 20).every((status) => status === 401)).toBe(true);
  expect(statuses[20]).toBe(429);
}, 30_000);
