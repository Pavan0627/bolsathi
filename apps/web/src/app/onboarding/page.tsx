"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { PreferencesForm } from "@/components/PreferencesForm";
import { ErrorNote, Loading, PageTitle, QuizFields } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { Me, Question } from "@/lib/types";

function Placement({ onLevel }: { onLevel: (level: string) => void }) {
  const { data, error, reload } = useApi<Question[]>("/placement");
  const [answers, setAnswers] = useState<number[]>([]);
  const [failure, setFailure] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      onLevel((await api<{ level: string }>("/placement", "POST", { answers })).level);
    } catch (reason) {
      setFailure((reason as Error).message);
    }
  }

  if (error) return <ErrorNote retry={reload}>{error.message}</ErrorNote>;
  if (!data) return <Loading />;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <QuizFields questions={data} answers={answers} onChange={(index, option) => setAnswers((old) => Object.assign([...old], { [index]: option }))} />
      <ErrorNote>{failure}</ErrorNote>
      <button className="btn">See my level</button>
    </form>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const me = useApi<Me>("/me");
  const [testing, setTesting] = useState(false);
  const [level, setLevel] = useState<string>();
  const signedOut = me.error?.status === 401;
  useEffect(() => { if (signedOut) router.replace("/login"); }, [signedOut, router]);

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      {me.error && !signedOut && <ErrorNote retry={me.reload}>{me.error.message}</ErrorNote>}
      {!me.data ? !me.error && <Loading /> : testing ? (
        <>
          <PageTitle title="Find your level">Eight quick questions. If you are not sure, take your best guess.</PageTitle>
          <Placement onLevel={(result) => { setLevel(result); setTesting(false); }} />
        </>
      ) : (
        <>
          <PageTitle title={`Hello, ${me.data.name}`}>A few choices so your lessons and your tutor fit you. You can change them later.</PageTitle>
          <PreferencesForm initial={me.data.preferences} level={level} submitLabel="Start learning" onSaved={() => router.replace("/dashboard")}>
            {level
              ? <p role="status" className="font-medium text-leaf">Your answers suggest {level}. Change it if it feels wrong.</p>
              : <button type="button" className="btn-quiet justify-self-start" onClick={() => setTesting(true)}>Not sure? Take a 2-minute test</button>}
          </PreferencesForm>
        </>
      )}
    </main>
  );
}
