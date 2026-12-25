"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ErrorNote } from "@/components/ui";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    setBusy(true);
    setError("");
    try {
      await api("/auth/forgot", "POST", { email });
      setSent(true);
    } catch (reason) {
      setError((reason as Error).message);
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <h1 className="mb-4 text-3xl font-bold tracking-tight">Reset your password</h1>
      {sent ? <p role="status">If that email has an account, a link is on its way. It works for 30 minutes. Check your spam folder too.</p> : (
        <form method="post" onSubmit={submit} className="grid gap-4">
          <label>Email<input name="email" type="email" required maxLength={255} autoComplete="email" className="field" /></label>
          <ErrorNote>{error}</ErrorNote>
          <button className="btn" disabled={busy}>Email me a link</button>
        </form>
      )}
      <Link href="/login" className="mt-6 font-semibold text-leaf underline">Back to log in</Link>
    </main>
  );
}
