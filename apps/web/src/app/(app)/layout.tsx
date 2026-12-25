"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ErrorNote, Loading } from "@/components/ui";
import { useApi } from "@/lib/api";
import { MeContext } from "@/lib/me";
import type { Me } from "@/lib/types";

const LINKS = [["/dashboard", "Today"], ["/learn", "Lessons"], ["/tutor", "Tutor"], ["/vocabulary", "Words"], ["/settings", "Settings"]] as const;

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, error, reload } = useApi<Me>("/me");
  const redirect = error?.status === 401 ? "/login" : data && !data.preferences ? "/onboarding" : null;
  useEffect(() => { if (redirect) router.replace(redirect); }, [redirect, router]);

  return (
    <>
      <header className="border-b border-ink/12 bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
          <Link href="/dashboard" className="py-3 text-lg font-semibold text-leaf">BolSathi</Link>
          <nav aria-label="Main" className="-mx-2 flex overflow-x-auto">
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}
                className="flex min-h-11 items-center border-b-3 border-transparent px-2.5 hover:text-leaf aria-[current=page]:border-marigold aria-[current=page]:font-semibold sm:px-3">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {error && !redirect && <ErrorNote retry={reload}>{error.message}</ErrorNote>}
        {data?.preferences ? <MeContext value={{ me: data, reload }}>{children}</MeContext> : !error && <Loading />}
      </main>
    </>
  );
}
