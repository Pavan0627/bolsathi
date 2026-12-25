"use client";

import Link from "next/link";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { useApi } from "@/lib/api";
import { useMe } from "@/lib/me";
import type { LessonSummary } from "@/lib/types";

export default function LearnPage() {
  const { me } = useMe();
  const { data, error, reload } = useApi<LessonSummary[]>("/lessons");
  if (error) return <ErrorNote retry={reload}>{error.message}</ErrorNote>;
  if (!data) return <Loading />;
  return (
    <>
      <PageTitle title="Lessons">Your path from A1 to C2. Score 60% in a quiz to complete a lesson and collect its words.</PageTitle>
      {[...new Set(data.map((item) => item.level))].map((level) => (
        <section key={level} className="mb-8">
          <h2 className="mb-3 text-xl font-bold">{level}{me.preferences?.level === level && <span className="ml-2 text-base font-medium text-leaf">Your level</span>}</h2>
          <ul className="divide-y divide-ink/12 border-y border-ink/12">
            {data.filter((item) => item.level === level).map((item) => (
              <li key={item.slug}>
                <Link href={`/learn/${item.slug}`} className="flex items-center justify-between gap-4 py-3 hover:text-leaf">
                  <span><span className="font-semibold">{item.title}</span><span className="block text-ink/75">{item.objective}</span></span>
                  <span className="shrink-0 text-sm font-medium">{item.completed ? `Done, ${item.bestScore}%` : item.bestScore !== null ? `Best ${item.bestScore}%` : "Start"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
