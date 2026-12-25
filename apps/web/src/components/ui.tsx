import type { ReactNode } from "react";

export function ErrorNote({ children, retry }: { children?: ReactNode; retry?: () => void }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-lg border border-brick/40 bg-brick/8 px-4 py-3 text-brick">
      {children}{" "}
      {retry && <button type="button" onClick={retry} className="cursor-pointer font-semibold underline">Try again</button>}
    </div>
  );
}

export const Loading = () => <p role="status" className="py-10 text-ink/70">Loading…</p>;

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-ink/75">{children}</p>}
    </header>
  );
}

export function QuizFields({ questions, answers, onChange, results }: {
  questions: { question: string; options: string[] }[];
  answers: (number | undefined)[];
  onChange: (index: number, option: number) => void;
  results?: { correct: boolean; answer: number }[] | undefined;
}) {
  return questions.map((item, index) => (
    <fieldset key={item.question} className="card" disabled={Boolean(results)}>
      <legend className="float-left mb-3 w-full font-semibold">{index + 1}. {item.question}</legend>
      <div className="clear-both grid gap-1">
        {item.options.map((option, value) => (
          <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 has-checked:bg-leaf/10">
            <input type="radio" name={`q${index}`} required checked={answers[index] === value} onChange={() => onChange(index, value)} className="size-4 accent-leaf" />
            {option}
          </label>
        ))}
      </div>
      {results?.[index] && (
        <p className={`mt-2 font-medium ${results[index].correct ? "text-leaf" : "text-brick"}`}>
          {results[index].correct ? "Correct" : `Correct answer: ${item.options[results[index].answer]}`}
        </p>
      )}
    </fieldset>
  ));
}
