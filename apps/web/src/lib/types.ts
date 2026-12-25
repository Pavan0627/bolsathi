export type Preferences = { nativeLanguage: string; level: string; goal: string; dailyMinutes: number };
export type Me = { name: string; email: string; hasPassword: boolean; preferences: Preferences | null };
export type Features = { tutor: boolean; live: boolean; video: boolean; google: boolean; email: boolean };
export type Language = { code: string; name: string; nativeName: string };
export type Question = { question: string; options: string[] };
export type Word = { id: string; word: string; meaning: string; box: number; due: boolean };
export type LessonSummary = { slug: string; level: string; title: string; objective: string; bestScore: number | null; completed: boolean };
export type Lesson = {
  slug: string; level: string; title: string; objective: string; explanation: string;
  examples: string[]; vocabulary: { word: string; meaning: string }[]; quiz: Question[];
};
export type QuizResult = { score: number; passed: boolean; results: { correct: boolean; answer: number }[] };
export type Report = {
  grammar: number; vocabulary: number; fluency: number; summary: string; recommendation: string;
  mistakes: { original: string; corrected: string; explanation: string }[];
  newWords: { word: string; meaning: string }[];
};
export type Message = { id: number; role: "user" | "assistant"; content: string };
export type Conversation = { id: string; title: string; objective: string; ended: boolean; report: Report | null; messages: Message[] };
export type Scenario = { slug: string; title: string; level: string; objective: string };
export type ConversationSummary = { id: string; title: string; startedAt: string; ended: boolean };
export type Dashboard = {
  name: string; level: string; dailyMinutes: number; streak: number; totalMinutes: number;
  week: { day: string; minutes: number }[];
  lessonsCompleted: number; lessonsTotal: number; words: number; wordsDue: number; tutorReady: boolean;
  nextLesson: { slug: string; title: string; level: string } | null;
  reports: { id: string; title: string; endedAt: string; grammar: number; vocabulary: number; fluency: number }[];
};
