import nodemailer from "nodemailer";
import type { Config } from "../config.ts";

export type Mailer = (to: string, subject: string, text: string) => Promise<void>;

export function createMailer(config: Config): Mailer | undefined {
  const { SMTP_HOST: host, SMTP_PORT: port, SMTP_USER: user, SMTP_PASSWORD: pass } = config;
  const from = config.EMAIL_FROM ?? user;
  if (!host || !from) return undefined;
  const local = host === "localhost" || host === "127.0.0.1";
  const transport = nodemailer.createTransport({
    host, port,
    secure: port === 465,
    requireTLS: !local, // Never send a password or a reset link over an unencrypted connection.
    ...(user && pass && { auth: { user, pass } }),
    connectionTimeout: 15_000,
  });
  return async (to, subject, text) => {
    await transport.sendMail({ from: { name: "BolSathi", address: from }, to, subject, text });
  };
}
