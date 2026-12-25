"use client";

import Link from "next/link";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Dashboard } from "@/lib/types";

const weekday = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" });

export default function DashboardPage() {
  const { data, error, reload } = useApi<Dashboard>("/dashboard");
  if (error) return <ErrorNote retry={reload}>{error.message}</ErrorNote>;
  if (!data) return <Loading />;

  const today = data.week.at(-1)?.minutes ?? 0;
  const left = Math.max(data.dailyMinutes - today, 0);
  const stats = [
    ["Day streak", data.streak], ["Minutes in total", data.totalMinutes],
    ["Lessons done", `${data.lessonsCompleted} of ${data.lessonsTotal}`], ["Words collected", data.words],
  ] as const;

  return (
    <>
      <PageTitle title={`Hello, ${data.name}`}>
        {left ? `${today} of ${data.dailyMinutes} minutes done today. You are at level ${data.level}.` : `You reached your ${data.dailyMinutes}-minute goal today. Well done!`}
      </PageTitle>
      <section aria-label="Today's plan" className="grid gap-3 md:grid-cols-3">
        <div className="card flex flex-col items-start gap-3 md:col-span-2 md:row-span-2">
          <h2 className="text-xl font-bold">Speak with Sathi</h2>
          <p className="grow text-ink/80">{data.tutorReady ? "Pick a situation and talk it through. You get a report at the end." : "The tutor needs an AI key before it can talk. Lessons and words work without it."}</p>
          <Link href="/tutor" className="btn">{data.tutorReady ? "Start speaking" : "See situations"}</Link>
        </div>
        <Link href={data.nextLesson ? `/learn/${data.nextLesson.slug}` : "/learn"} className="card hover:border-leaf">
          <h2 className="font-bold">Next lesson</h2>
          <p className="text-ink/80">{data.nextLesson ? `${data.nextLesson.level}: ${data.nextLesson.title}` : "All done from your level up. Review any lesson."}</p>
        </Link>
        <Link href="/vocabulary" className="card hover:border-leaf">
          <h2 className="font-bold">Review words</h2>
          <p className="text-ink/80">{data.wordsDue ? `${data.wordsDue} ready to review` : "Nothing to review right now"}</p>
        </Link>
      </section>
      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-ink/12 py-5 sm:grid-cols-4">
        {stats.map(([label, value]) => <div key={label}><dt className="text-sm text-ink/70">{label}</dt><dd className="text-2xl font-bold tabular-nums">{value}</dd></div>)}
      </dl>
      <section className="mt-8">
        <h2 className="mb-3 text-xl font-bold">This week</h2>
        <ol className="grid grid-cols-7 gap-1 text-center sm:gap-2">
          {data.week.map(({ day, minutes }) => (
            <li key={day} className={`rounded-lg border py-3 ${minutes ? "border-leaf bg-leaf/10" : "border-ink/12"}`}>
              <span className="block text-sm text-ink/70">{weekday(day)}</span>
              <span className="font-bold tabular-nums">{minutes}</span><span className="block text-xs text-ink/70">min</span>
            </li>
          ))}
        </ol>
      </section>
      {data.reports.length > 0 && (
        <section className="mt-8 overflow-x-auto">
          <h2 className="mb-3 text-xl font-bold">Recent reports</h2>
          <table className="w-full min-w-md text-left">
            <thead className="text-sm text-ink/70"><tr><th className="py-2 font-medium">Conversation</th><th className="font-medium">Grammar</th><th className="font-medium">Vocabulary</th><th className="font-medium">Fluency</th></tr></thead>
            <tbody>{data.reports.map((row) => (
              <tr key={row.id} className="border-t border-ink/12 tabular-nums">
                <td className="py-3"><Link href={`/tutor/${row.id}`} className="font-medium text-leaf underline">{row.title}</Link> <span className="text-sm text-ink/70">{new Date(row.endedAt).toLocaleDateString()}</span></td>
                <td>{row.grammar}</td><td>{row.vocabulary}</td><td>{row.fluency}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
    </>
  );
}
