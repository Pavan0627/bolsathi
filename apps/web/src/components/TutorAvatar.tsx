export type TutorState = "idle" | "listening" | "thinking" | "speaking";

const LABELS: Record<TutorState, string> = {
  idle: "Your turn", listening: "Listening to you…", thinking: "Thinking…", speaking: "Speaking…",
};

/** An illustrated tutor. A video avatar can replace this component without touching the lesson logic. */
export function TutorAvatar({ state }: { state: TutorState }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-leaf transition-shadow ${state === "listening" ? "ring-4 ring-marigold" : ""}`}>
      <svg viewBox="0 0 320 300" role="img" aria-label="Sathi, your English teacher" className="mx-auto block max-h-80 w-full">
        <circle cx="160" cy="150" r="118" fill="#f2b441" />
        <path d="M94 205V122a66 66 0 0 1 132 0v83z" fill="#2b1d1a" />
        <path d="M50 300c4-52 44-76 110-76s106 24 110 76z" fill="#fbf7f0" />
        <path d="M112 232c10 40 86 40 96 0l-24-8h-48z" fill="#a63a24" />
        <path d="M138 188h44v38a22 22 0 0 1-44 0z" fill="#a86f4c" />
        <ellipse cx="160" cy="146" rx="48" ry="58" fill="#bd8059" />
        <path d="M111 140c4-46 30-60 49-60s45 14 49 60c-16-10-30-26-36-42-12 20-36 36-62 42z" fill="#2b1d1a" />
        <circle cx="160" cy="118" r="4" fill="#a63a24" />
        <g className="eyes" fill="#1d2a2b"><circle cx="142" cy="144" r="5" /><circle cx="178" cy="144" r="5" /></g>
        <g fill="none" stroke="#2b1d1a" strokeWidth="3" strokeLinecap="round">
          <path d={state === "thinking" ? "M133 129q9-7 17-2" : "M133 132q9-6 17-1"} />
          <path d={state === "thinking" ? "M170 124q9-5 17 1" : "M170 131q9-5 17 1"} />
          <path d="M160 150q-5 12 2 13" stroke="#8f5a3c" />
        </g>
        {state === "speaking"
          ? <ellipse className="mouth mouth-talking" cx="160" cy="180" rx="13" ry="9" fill="#6d1f16" />
          : <path d="M146 177q14 13 28 0" fill="none" stroke="#6d1f16" strokeWidth="4" strokeLinecap="round" />}
      </svg>
      <p role="status" className="absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1 text-sm font-medium text-white">{LABELS[state]}</p>
    </div>
  );
}
