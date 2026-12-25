import Link from "next/link";

const LANGUAGES = [
  { code: "mr", name: "मराठी" },
  { code: "hi", name: "हिन्दी" },
  { code: "te", name: "తెలుగు" },
  { code: "ta", name: "தமிழ்" },
  { code: "bn", name: "বাংলা" },
  { code: "gu", name: "ગુજરાતી" },
  { code: "kn", name: "ಕನ್ನಡ" },
  { code: "ml", name: "മലയാളം" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <p className="text-xl font-semibold text-leaf">
        BolSathi <span lang="mr" className="font-normal">· बोलसाथी</span>
      </p>
      <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">
        Speak English with someone who speaks your language.
      </h1>
      <p className="max-w-xl text-lg leading-relaxed">
        Practise out loud, get gentle corrections, and see them explained in the language you
        think in.
      </p>
      <ul aria-label="Teaching languages" className="flex flex-wrap gap-x-6 gap-y-2 text-lg text-leaf">
        {LANGUAGES.map(({ code, name }) => (
          <li key={code} lang={code}>{name}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3 border-t border-ink/15 pt-6">
        <Link href="/register" className="btn">Start learning</Link>
        <Link href="/login" className="btn-quiet">Log in</Link>
      </div>
    </main>
  );
}
