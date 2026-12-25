"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PreferencesForm } from "@/components/PreferencesForm";
import { ErrorNote, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { useMe } from "@/lib/me";

export default function SettingsPage() {
  const router = useRouter();
  const { me, reload } = useMe();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function leave(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      router.replace("/");
    } catch (reason) {
      setError((reason as Error).message);
    }
  }

  function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const confirmation = new FormData(event.currentTarget).get("confirmation");
    void leave(() => api("/me/delete", "POST", { confirmation }));
  }

  return (
    <div className="max-w-xl">
      <PageTitle title="Settings">Signed in as {me.email}</PageTitle>
      <PreferencesForm initial={me.preferences} submitLabel="Save changes" onSaved={() => { setSaved(true); void reload(); }} />
      {saved && <p role="status" className="mt-3 font-medium text-leaf">Saved.</p>}
      <section className="mt-10 grid gap-4 border-t border-ink/12 pt-6">
        <ErrorNote>{error}</ErrorNote>
        <button type="button" className="btn-quiet justify-self-start" onClick={() => leave(() => api("/auth/logout", "POST"))}>Log out</button>
        <details>
          <summary className="cursor-pointer text-brick underline">Delete my account</summary>
          <form onSubmit={remove} className="mt-3 grid gap-3">
            <p>This permanently deletes your lessons, words, conversations and reports.</p>
            {me.hasPassword
              ? <label>Your password<input name="confirmation" type="password" required autoComplete="current-password" className="field" /></label>
              : <label>Type your email to confirm<input name="confirmation" type="email" required autoComplete="off" className="field" /></label>}
            <button className="btn justify-self-start bg-brick hover:bg-brick/90">Delete everything</button>
          </form>
        </details>
      </section>
    </div>
  );
}
