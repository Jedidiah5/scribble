import Link from "next/link";
import type { ReactNode } from "react";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col gap-4 px-4 py-10 text-ink">
      <header>
        <p className="text-sm font-semibold text-muted">
          <Link href="/login" className="inline-flex min-h-11 items-center">
            Scribble
          </Link>
        </p>
        <h1 className="mt-1 font-sans text-4xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        <p className="mt-2 font-sans text-sm text-muted">Last updated {updated}</p>
      </header>

      <article className="flex flex-col gap-6 font-sans text-[15px] leading-relaxed text-ink">
        {children}
      </article>

      <nav
        aria-label="Legal"
        className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 font-sans text-sm text-muted"
      >
        <Link href="/privacy" className="inline-flex min-h-11 items-center">
          Privacy
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/terms" className="inline-flex min-h-11 items-center">
          Terms
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/login" className="inline-flex min-h-11 items-center">
          Sign in
        </Link>
      </nav>
    </main>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-sans text-xl font-semibold tracking-tight text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}
