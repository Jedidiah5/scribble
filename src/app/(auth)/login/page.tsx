import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "@/components/auth/LoginForm";
import { oauthProviderSchema } from "@/lib/auth/oauth";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string; provider?: string }>;
}) {
  const params = await searchParams;
  const provider = oauthProviderSchema.safeParse(params.provider);
  const oauthOffMessage =
    params.error === "oauth-off"
      ? provider.success
        ? `${provider.data === "google" ? "Google" : "Apple"} sign-in isn't switched on yet.`
        : "That sign-in isn't switched on yet."
      : null;

  return (
    <section className="flex flex-col gap-6">
      {params.error === "auth" ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          That sign-in did not work. Try again, or continue on this device.
        </p>
      ) : null}
      {oauthOffMessage ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {oauthOffMessage}
        </p>
      ) : null}

      <LoginForm />

      <p className="text-center font-sans text-xs text-muted">
        <Link
          href="/privacy"
          className="inline-flex min-h-11 items-center px-1"
        >
          Privacy
        </Link>
        <span aria-hidden="true"> · </span>
        <Link href="/terms" className="inline-flex min-h-11 items-center px-1">
          Terms
        </Link>
      </p>
    </section>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string; provider?: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading…</p>}
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
