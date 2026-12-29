import { Suspense } from "react";
import { CallbackClient } from "./CallbackClient";
import { safeNextPath } from "@/lib/auth/safe-next";

async function CallbackContent({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    next?: string;
    error?: string;
    error_description?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <CallbackClient
      code={params.code ?? null}
      next={safeNextPath(params.next, "")}
      authError={params.error ?? null}
      authErrorDescription={params.error_description ?? null}
    />
  );
}

export default function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    next?: string;
    error?: string;
    error_description?: string;
  }>;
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
