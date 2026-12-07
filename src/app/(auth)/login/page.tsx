import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <section className="flex flex-col gap-6">
      <header>
        <p className="font-hand text-4xl font-bold text-ink underline decoration-tomato decoration-2 underline-offset-4">
          scribble
        </p>
        <h1 className="mt-4 font-display text-3xl text-ink">Log in</h1>
        <p className="mt-2 font-sans text-sm text-muted">
          We will email you a magic link. No password.
        </p>
      </header>

      {params.error === "auth" ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          That sign-in link did not work. Request a new one.
        </p>
      ) : null}

      <div className="rounded-sm border-[1.5px] border-ink bg-card p-5 shadow-[3px_3px_0_0_var(--ink)]">
        <LoginForm />
      </div>
    </section>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading…</p>}
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
