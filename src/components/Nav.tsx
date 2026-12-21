"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthGate";

const PAGES = [
  { href: "/", label: "To-Do", num: "01" },
  { href: "/notes", label: "Notes", num: "02" },
  { href: "/topics", label: "Topics", num: "03" },
];

export default function Nav() {
  const path = usePathname();
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-5">
        <Link href="/" className="font-display flex shrink-0 items-center gap-2 text-xl font-semibold text-ink sm:text-2xl">
          <span className="h-3 w-3 bg-amber" />
          <span>
            Daily<span className="text-amber">.</span>
          </span>
        </Link>

        <ul className="flex items-center gap-0.5 sm:gap-1">
          {PAGES.map((p) => {
            const active = p.href === "/" ? path === "/" : path.startsWith(p.href);
            return (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className={`flex items-baseline gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold transition-colors sm:px-4 ${
                    active ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"
                  }`}
                >
                  <span className={`hidden text-[10px] sm:inline ${active ? "text-amber" : "text-muted"}`}>{p.num}</span>
                  {p.label}
                </Link>
              </li>
            );
          })}
          <li className="ml-1 flex items-center border-l border-ink/15 pl-1 sm:ml-2 sm:pl-3">
            <button
              onClick={signOut}
              title={user.email ?? undefined}
              aria-label="Sign out"
              className="flex items-center gap-1.5 rounded-full px-2 py-2 text-sm text-ink/60 hover:bg-ink/5 hover:text-ink sm:px-3"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </li>
        </ul>
      </nav>
    </header>
  );
}
