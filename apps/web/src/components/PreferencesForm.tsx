"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { api, useApi } from "@/lib/api";
import type { Language, Preferences } from "@/lib/types";
import { ErrorNote, Loading } from "./ui";

const LEVELS = [
  ["A1", "Beginner: a few words"], ["A2", "Elementary: simple daily talk"], ["B1", "Intermediate: I can explain myself"],
  ["B2", "Upper intermediate: I work in English"], ["C1", "Advanced: fluent, polishing"], ["C2", "Mastery: near-native"],
] as const;
const GOALS = ["Everyday conversation", "Professional communication", "Job interviews", "Travel", "Studies and exams"];

export function PreferencesForm({ initial, level, submitLabel, onSaved, children }: {
  initial?: Preferences | null; level?: string | undefined; submitLabel: string; onSaved: () => void; children?: ReactNode;
}) {
  const languages = useApi<Language[]>("/languages");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api("/preferences", "PUT", {
        ...form,
        dailyMinutes: Number(form.dailyMinutes),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      });
      onSaved();
    } catch (reason) {
      setError((reason as Error).message);
    }
    setBusy(false);
  }

  if (languages.error) return <ErrorNote retry={languages.reload}>{languages.error.message}</ErrorNote>;
  if (!languages.data) return <Loading />;
  return (
    <form onSubmit={submit} className="grid gap-5">
      <label>I think in
        <select name="nativeLanguage" defaultValue={initial?.nativeLanguage ?? "mr"} className="field">
          {languages.data.map((item) => <option key={item.code} value={item.code}>{item.nativeName} ({item.name})</option>)}
        </select>
      </label>
      <label>My English today
        <select key={level} name="level" defaultValue={level ?? initial?.level ?? "A1"} className="field">
          {LEVELS.map(([code, text]) => <option key={code} value={code}>{code} – {text}</option>)}
        </select>
      </label>
      {children}
      <label>I am learning for
        <select name="goal" defaultValue={initial?.goal ?? GOALS[0]} className="field">{GOALS.map((goal) => <option key={goal}>{goal}</option>)}</select>
      </label>
      <label>Time each day
        <select name="dailyMinutes" defaultValue={initial?.dailyMinutes ?? 30} className="field">
          {[15, 30, 60].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
        </select>
      </label>
      <ErrorNote>{error}</ErrorNote>
      <button className="btn" disabled={busy}>{submitLabel}</button>
    </form>
  );
}
