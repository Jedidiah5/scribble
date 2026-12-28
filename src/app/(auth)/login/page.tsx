import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string }>;
}) {
  const params = await searchParams;

  return (
    <section className="flex flex-col gap-6">
      {params.error === "auth" ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          That sign-in did not work. Try again, or continue on this device.
        </p>
      ) : null}

      <LoginForm />
    </section>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading…</p>}
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
