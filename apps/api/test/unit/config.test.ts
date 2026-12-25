import { expect, test } from "vitest";
import { loadConfig } from "../../src/config.ts";

const DATABASE_URL = "postgresql://user:pass@localhost:5432/db";

test("applies defaults and converts the port", () => {
  expect(loadConfig({ DATABASE_URL }).API_PORT).toBe(4000);
  expect(loadConfig({ DATABASE_URL, API_PORT: "5000" }).API_PORT).toBe(5000);
});

test("names the bad variable without printing its value", () => {
  expect(() => loadConfig({})).toThrow("DATABASE_URL");
  expect(() => loadConfig({ DATABASE_URL: "mysql://hunter2@x/db" })).toThrow(
    /^Invalid or missing environment variables: DATABASE_URL$/,
  );
});
