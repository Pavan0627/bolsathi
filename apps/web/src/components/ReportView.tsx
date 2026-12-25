import type { Report } from "@/lib/types";

export function ReportView({ report }: { report: Report }) {
  const scores = [["Grammar", report.grammar], ["Vocabulary", report.vocabulary], ["Fluency", report.fluency]] as const;
  return (
    <section aria-labelledby="report" className="grid gap-6">
      <div>
        <h2 id="report" className="text-2xl font-bold">Your report</h2>
        <p className="mt-2 max-w-2xl">{report.summary}</p>
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {scores.map(([name, value]) => (
          <div key={name} className="card">
            <dt className="text-sm text-ink/70">{name}</dt>
            <dd className="text-3xl font-bold tabular-nums">{value}<span className="text-base font-normal text-ink/60">/100</span></dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-ink/70">These are AI estimates from the words you used. Pronunciation is not scored, because text cannot show how you sounded.</p>
      {report.mistakes.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-bold">Sentences to fix</h3>
          <ul className="grid gap-3">
            {report.mistakes.map((mistake, index) => (
              <li key={index} className="card">
                <p className="text-brick"><span className="sr-only">You said: </span><s>{mistake.original}</s></p>
                <p className="font-semibold text-leaf"><span className="sr-only">Correct: </span>{mistake.corrected}</p>
                <p className="mt-1 text-ink/80">{mistake.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {report.newWords.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-bold">Words added to your list</h3>
          <ul className="grid gap-1">{report.newWords.map((item) => <li key={item.word}><b>{item.word}</b>: {item.meaning}</li>)}</ul>
        </div>
      )}
      <p className="card"><b>Next:</b> {report.recommendation}</p>
    </section>
  );
}
