import { Suspense } from "react";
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
