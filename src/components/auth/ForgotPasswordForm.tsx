"use client";

import Link from "next/link";
import { useState } from "react";

import { friendlyAuthError } from "@/lib/auth/errors";
import { forgotPasswordSchema } from "@/lib/auth/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address");
      return;
    }

    if (!isSupabaseConfigured()) {
      setError(
        "Password reset needs the Scribble server. Continue on this device from the login screen.",
      );
      return;
    }

    const supabase = tryCreateClient();
    if (!supabase) {
      setError(
        "Password reset needs the Scribble server. Continue on this device from the login screen.",
      );
      return;
    }

    setPending(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        },
      );
      if (resetError) {
        setError(friendlyAuthError(resetError));
        return;
      }
      setMessage(
        "If that email has an account, a reset link is on its way. Check your inbox.",
      );
    } catch (err) {
      setError(
        friendlyAuthError(err instanceof Error ? err : { message: "network" }),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 font-sans text-sm text-ink">
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-tomato"
        />
      </label>

      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="font-sans text-sm text-pen" role="status">
          {message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-sm bg-ink px-4 py-2 font-sans text-sm font-semibold text-card disabled:opacity-60"
      >
        {pending ? "Sending…" : "Email me a reset link"}
      </button>

      <p className="font-sans text-sm text-muted">
        <Link href="/login" className="text-tomato underline underline-offset-2">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
