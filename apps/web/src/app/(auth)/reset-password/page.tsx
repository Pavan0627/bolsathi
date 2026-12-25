"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorNote } from "@/components/ui";
import { api } from "@/lib/api";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setToken(new URLSearchParams(window.location.hash.slice(1)).get("token") ?? ""); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      await api("/auth/reset", "POST", { token, password });
      router.replace("/dashboard");
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <h1 className="mb-4 text-3xl font-bold tracking-tight">Choose a new password</h1>
      {token === "" ? <p>This link is not complete. Open it again from your email.</p> : (
        <form method="post" onSubmit={submit} className="grid gap-4">
          <label>New password <span className="text-ink/65">(at least 10 characters)</span>
            <input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" className="field" />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button className="btn" disabled={busy || !token}>Save and log in</button>
        </form>
      )}
      <Link href="/forgot-password" className="mt-6 font-semibold text-leaf underline">Get a new link</Link>
    </main>
  );
}
