import { Suspense } from "react";
import { CallbackClient } from "./CallbackClient";

async function CallbackContent({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  const params = await searchParams;
  return (
    <CallbackClient
      code={params.code ?? null}
      next={params.next && params.next.startsWith("/") ? params.next : "/today"}
    />
  );
}

export default function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 flex-col items-center justify-center px-4">
          <p className="font-sans text-sm text-muted">Signing you in…</p>
        </main>
      }
    >
      <CallbackContent searchParams={searchParams} />
    </Suspense>
  );
}
