"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api, useApi } from "@/lib/api";
import type { Features } from "@/lib/types";
import { ErrorNote } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "register";
  const { data: features } = useApi<Features>("/features");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "google") setError("Google login did not work. Please try again.");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/auth/${mode}`, "POST", Object.fromEntries(new FormData(event.currentTarget)));
      router.replace(isNew ? "/onboarding" : "/dashboard");
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <Link href="/" className="mb-8 text-xl font-semibold text-leaf">BolSathi</Link>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">{isNew ? "Create your account" : "Welcome back"}</h1>
      {features?.google && (
        <>
          <a href="/api/v1/auth/google" className="btn-quiet bg-card">Continue with Google</a>
          <p className="my-4 text-center text-ink/70">or use your email</p>
        </>
      )}
      <form method="post" onSubmit={submit} className="grid gap-4">
        {isNew && <label>Your name<input name="name" required maxLength={80} autoComplete="name" className="field" /></label>}
        <label>Email<input name="email" type="email" required maxLength={255} autoComplete="email" className="field" /></label>
        <label>
          Password{isNew && <span className="text-ink/65"> (at least 10 characters)</span>}
          <input name="password" type="password" required minLength={isNew ? 10 : undefined} maxLength={200} autoComplete={isNew ? "new-password" : "current-password"} className="field" />
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn" disabled={busy}>{isNew ? "Create account" : "Log in"}</button>
      </form>
      {!isNew && features?.email && <Link href="/forgot-password" className="mt-4 text-leaf underline">Forgot your password?</Link>}
      <p className="mt-6">
        {isNew ? "Already have an account? " : "New here? "}
        <Link href={isNew ? "/login" : "/register"} className="font-semibold text-leaf underline">{isNew ? "Log in" : "Create an account"}</Link>
      </p>
    </main>
  );
}
