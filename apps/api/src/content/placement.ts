export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];

/** Two questions per step. Passing a step moves the learner up one level. */
export const PLACEMENT = [
  { question: "She ___ a teacher.", options: ["are", "is", "am"], answer: 1 },
  { question: "I ___ tea every morning.", options: ["drink", "drinks", "drinking"], answer: 0 },
  { question: "Yesterday we ___ to the market.", options: ["go", "gone", "went"], answer: 2 },
  { question: "This road is ___ than that one.", options: ["longer", "more long", "longest"], answer: 0 },
  { question: "I ___ here since 2020.", options: ["am living", "have lived", "live"], answer: 1 },
  { question: "If it rains, we ___ at home.", options: ["will stay", "stayed", "would stayed"], answer: 0 },
  { question: "If I had known, I ___ you.", options: ["would call", "will call", "would have called"], answer: 2 },
  { question: "The report ___ by Friday.", options: ["must be finished", "must finish", "must finished"], answer: 0 },
];

/** Stops at C1 at most: short multiple-choice questions cannot establish mastery. */
export function placementLevel(answers: number[]): Level {
  let step = 0;
  while (step < 4 && [0, 1].every((i) => answers[step * 2 + i] === PLACEMENT[step * 2 + i]?.answer)) step += 1;
  return LEVELS[step] ?? "A1";
}
