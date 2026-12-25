import { z } from "zod";

const optional = z.string().trim().optional().transform((value) => value || undefined);
/** Blank lines in .env count as "not set", so the default applies. */
const withDefault = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_HOST: z.string().default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** The address learners open. Used in emails and for Google login. */
  APP_URL: withDefault(z.url({ protocol: /^https?$/ }).default("http://localhost:3000")).transform((url) => url.replace(/\/+$/, "")),
  /** Set to false only for plain-HTTP use on your own computer. */
  COOKIE_SECURE: withDefault(z.stringbool().default(true)),
  /** Number of reverse proxies in front of the API (the web app is one). */
  TRUST_PROXY_HOPS: withDefault(z.coerce.number().int().min(0).max(5).default(1)),

  /** Any provider with an OpenAI-compatible /chat/completions endpoint. */
  AI_BASE_URL: optional,
  AI_API_KEY: optional,
  AI_MODEL: optional,
  AI_DAILY_MESSAGE_LIMIT: withDefault(z.coerce.number().int().min(1).default(100)),

  /** Live voice uses the Gemini Live API, so it needs AI_BASE_URL to point at Gemini. */
  LIVE_BASE_URL: withDefault(z.url().default("https://generativelanguage.googleapis.com")),
  LIVE_MODEL: withDefault(z.string().default("gemini-live-1")),
  LIVE_DAILY_CALLS: withDefault(z.coerce.number().int().min(0).default(10)),

  /** Realistic video tutor from liveavatar.com. */
  LIVEAVATAR_BASE_URL: withDefault(z.url().default("https://api.liveavatar.com")),
  LIVEAVATAR_API_KEY: optional,
  LIVEAVATAR_AVATAR_ID: optional,
  LIVEAVATAR_SANDBOX: withDefault(z.stringbool().default(true)),
  LIVEAVATAR_MAX_SECONDS: withDefault(z.coerce.number().int().min(30).max(3600).default(120)),

  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,

  SMTP_HOST: optional,
  SMTP_PORT: withDefault(z.coerce.number().int().min(1).max(65535).default(465)),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  EMAIL_FROM: optional,
});

export type Config = z.infer<typeof schema>;

/** Validates the environment once at startup. Errors name the variable, never its value. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${names}`);
  }
  return result.data;
}
