"use client";

import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { ErrorNote, Loading, PageTitle, QuizFields } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { useSpeech, wordsHeard } from "@/lib/speech";
import type { Lesson, QuizResult } from "@/lib/types";

export default function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const path = `/lessons/${encodeURIComponent(slug)}`;
  const { data: lesson, error, reload } = useApi<Lesson>(path);
  const speech = useSpeech();
  const [active, setActive] = useState<string>();
  const [attempts, setAttempts] = useState<Record<string, ReturnType<typeof wordsHeard>>>({});
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<QuizResult>();
  const [failure, setFailure] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFailure("");
    try {
      setResult(await api<QuizResult>(`${path}/quiz`, "POST", { answers }));
    } catch (reason) {
      setFailure((reason as Error).message);
    }
  }

  function sayIt(sentence: string) {
    if (speech.listening) return speech.stopListening();
    setActive(sentence);
    speech.listen((heard) => setAttempts((old) => ({ ...old, [sentence]: wordsHeard(sentence, heard) })));
  }

  if (error) return <ErrorNote retry={reload}>{error.message}</ErrorNote>;
  if (!lesson) return <Loading />;
  return (
    <div className="mx-auto grid max-w-3xl gap-8">
      <div>
        <Link href="/learn" className="mb-4 inline-block text-leaf underline">All lessons</Link>
        <PageTitle title={lesson.title}>{lesson.level}: {lesson.objective}</PageTitle>
        <p className="text-lg leading-relaxed">{lesson.explanation}</p>
      </div>
      <section>
        <h2 className="mb-1 text-xl font-bold">Listen and say</h2>
        <p className="mb-3 text-ink/75">{speech.canListen ? "Say the sentence, then see which words your browser understood." : "Speaking practice needs Chrome or Edge. You can still listen here."}</p>
        <ErrorNote>{speech.error}</ErrorNote>
        <ul className="divide-y divide-ink/12">
          {lesson.examples.map((sentence) => {
            const attempt = attempts[sentence];
            const recording = speech.listening && active === sentence;
            return (
              <li key={sentence} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-52 grow">
                  <p className="text-lg">{sentence}</p>
                  {attempt && (
                    <p role="status" className="text-sm font-medium">
                      {attempt.every((item) => item.heard)
                        ? <span className="text-leaf">Every word was understood.</span>
                        : <span className="text-brick">Not understood: {attempt.filter((item) => !item.heard).map((item) => item.word).join(", ")}</span>}
                    </p>
                  )}
                </div>
                <div className="flex gap-3">
                  <button type="button" className="btn-quiet" aria-label={`Listen: ${sentence}`} onClick={() => speech.speak(sentence)}>Listen</button>
                  {speech.canListen && <button type="button" className="btn-quiet" disabled={speech.listening && !recording} aria-label={`${recording ? "Stop" : "Say"}: ${sentence}`} onClick={() => sayIt(sentence)}>{recording ? "Stop" : "Say it"}</button>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">New words</h2>
        <dl className="grid gap-2">{lesson.vocabulary.map((item) => <div key={item.word}><dt className="inline font-semibold">{item.word}</dt>: <dd className="inline">{item.meaning}</dd></div>)}</dl>
      </section>
      <form onSubmit={submit} className="grid gap-4">
        <h2 className="text-xl font-bold">Quiz</h2>
        <QuizFields questions={lesson.quiz} answers={answers} results={result?.results} onChange={(index, option) => setAnswers((old) => Object.assign([...old], { [index]: option }))} />
        <ErrorNote>{failure}</ErrorNote>
        {result ? (
          <div role="status" className="card flex flex-wrap items-center gap-4">
            <p className="grow font-semibold">{result.score}%. {result.passed ? "Lesson complete. The new words are in your list." : "Not yet. Read the explanation again, then retry."}</p>
            {result.passed ? <Link href="/dashboard" className="btn">Continue</Link> : <button type="button" className="btn" onClick={() => { setResult(undefined); setAnswers([]); }}>Try again</button>}
          </div>
        ) : <button className="btn justify-self-start">Check answers</button>}
      </form>
    </div>
  );
}
