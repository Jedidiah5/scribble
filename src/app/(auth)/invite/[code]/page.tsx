import { Suspense } from "react";
import { InviteForm } from "@/components/auth/InviteForm";
import { inviteCodeSchema } from "@/lib/auth/schemas";
import Link from "next/link";

async function InviteContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const parsed = inviteCodeSchema.safeParse(rawCode);

  if (!parsed.success) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="font-display text-3xl text-ink">Invalid invite</h1>
        <p className="font-sans text-sm text-muted">
          That invite link does not look right.
        </p>
        <Link
          href="/login"
          className="font-sans text-sm text-tomato underline underline-offset-2"
        >
          Go to log in
        </Link>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <header>
        <p className="font-hand text-4xl font-bold text-ink underline decoration-tomato decoration-2 underline-offset-4">
          scribble
        </p>
        <h1 className="mt-4 font-display text-3xl text-ink">You are invited</h1>
        <p className="mt-2 font-sans text-sm text-muted">
          Enter your email and we will send a join link.
        </p>
      </header>

      <div className="rounded-sm border-[1.5px] border-ink bg-card p-5 shadow-[3px_3px_0_0_var(--ink)]">
        <InviteForm code={parsed.data} />
      </div>
    </section>
  );
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <p className="font-sans text-sm text-muted">Loading invite…</p>
      }
    >
      <InviteContent params={params} />
    </Suspense>
  );
}
