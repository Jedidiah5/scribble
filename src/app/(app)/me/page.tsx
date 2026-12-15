import Link from "next/link";

export default function MePage() {
  return (
    <section className="flex flex-1 flex-col gap-4">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Me
        </p>
        <h1 className="mt-1 font-display text-4xl text-ink">Profile</h1>
      </header>
      <div className="rounded-sm border-[1.5px] border-ink bg-card p-5 shadow-[3px_3px_0_0_var(--ink)]">
        <p className="font-hand text-2xl text-pen">Coming soon.</p>
        <p className="mt-2 font-sans text-sm text-muted">
          Targets, body metrics and settings will live here.
        </p>
      </div>
      <Link
        href="/about"
        className="inline-flex min-h-11 items-center justify-center rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold shadow-[2px_2px_0_0_var(--ink)]"
      >
        About &amp; data credits
      </Link>
    </section>
  );
}
