"use client";

import { useState } from "react";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { useSpeech } from "@/lib/speech";
import type { Word } from "@/lib/types";

export default function VocabularyPage() {
  const { data, error, reload } = useApi<{ words: Word[]; lastBox: number }>("/vocabulary");
  const { speak } = useSpeech();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  if (error) return <ErrorNote retry={reload}>{error.message}</ErrorNote>;
  if (!data) return <Loading />;
  const due = data.words.filter((item) => item.due);
  const card = due[0];

  async function review(id: string, known: boolean) {
    setBusy(true);
    setFailure("");
    try {
      await api(`/vocabulary/${id}/review`, "POST", { known });
      setShown(false);
      await reload();
    } catch (reason) {
      setFailure((reason as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <PageTitle title="Words">Words you know come back after longer and longer gaps. Words you miss come back right away.</PageTitle>
      <ErrorNote>{failure}</ErrorNote>
      {card ? (
        <section aria-label="Review" className="card mx-auto my-6 grid max-w-lg justify-items-center gap-5 py-10 text-center">
          <p className="text-sm text-ink/70">{due.length} to review</p>
          <p className="text-4xl font-bold">{card.word}</p>
          <button type="button" className="btn-quiet" onClick={() => speak(card.word)}>Listen</button>
          {shown ? (
            <>
              <p className="text-lg">{card.meaning}</p>
              <div className="flex gap-3">
                <button type="button" className="btn-quiet" disabled={busy} onClick={() => review(card.id, false)}>I forgot</button>
                <button type="button" className="btn" disabled={busy} onClick={() => review(card.id, true)}>I knew it</button>
              </div>
            </>
          ) : <button type="button" className="btn" onClick={() => setShown(true)}>Show meaning</button>}
        </section>
      ) : <p className="card my-6">{data.words.length ? "Nothing to review right now. Come back tomorrow." : "Your list is empty. Complete a lesson to collect its words."}</p>}
      {data.words.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">All words ({data.words.length})</h2>
          <ul className="divide-y divide-ink/12 border-y border-ink/12">
            {data.words.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-2.5">
                <span><b>{item.word}</b>: {item.meaning}</span>
                <span className="shrink-0 text-sm text-ink/70">{item.box === 0 ? "New" : item.box === data.lastBox ? "Known well" : "Learning"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
