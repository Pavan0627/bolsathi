"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { ConversationSummary, Scenario } from "@/lib/types";

export default function TutorPage() {
  const router = useRouter();
  const scenarios = useApi<Scenario[]>("/scenarios");
  const past = useApi<ConversationSummary[]>("/conversations");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(scenario: string) {
    setBusy(true);
    setFailure("");
    try {
      router.push(`/tutor/${(await api<{ id: string }>("/conversations", "POST", { scenario })).id}`);
    } catch (reason) {
      setFailure((reason as Error).message);
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this conversation and its report?")) return;
    try {
      await api(`/conversations/${id}`, "DELETE");
      await past.reload();
    } catch (reason) {
      setFailure((reason as Error).message);
    }
  }

  return (
    <>
      <PageTitle title="Speak with Sathi">Choose a situation. Sathi plays the other person and corrects you kindly.</PageTitle>
      <ErrorNote>{failure}</ErrorNote>
      {scenarios.error && <ErrorNote retry={scenarios.reload}>{scenarios.error.message}</ErrorNote>}
      {!scenarios.data && !scenarios.error && <Loading />}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {scenarios.data?.map((item) => (
          <li key={item.slug}>
            <button type="button" disabled={busy} onClick={() => start(item.slug)} className="card h-full w-full cursor-pointer text-left hover:border-leaf disabled:opacity-60">
              <span className="block font-bold">{item.title}</span>
              <span className="block text-ink/80">{item.objective}</span>
              <span className="mt-2 block text-sm text-ink/70">From {item.level}</span>
            </button>
          </li>
        ))}
      </ul>
      {past.error && <div className="mt-8"><ErrorNote retry={past.reload}>{past.error.message}</ErrorNote></div>}
      {past.data && past.data.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Your conversations</h2>
          <ul className="divide-y divide-ink/12 border-y border-ink/12">
            {past.data.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 py-2">
                <Link href={`/tutor/${item.id}`} className="grow py-2 hover:text-leaf"><b>{item.title}</b> <span className="text-sm text-ink/70">{new Date(item.startedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}{!item.ended && ", in progress"}</span></Link>
                <button type="button" className="min-h-11 cursor-pointer px-2 text-brick underline" aria-label={`Delete ${item.title}`} onClick={() => remove(item.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
