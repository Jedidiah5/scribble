"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { friendlyAuthError } from "@/lib/auth/errors";
import { resetPasswordSchema } from "@/lib/auth/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";
import { PasswordField } from "./PasswordField";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let alive = true;
    async function check() {
      if (!isSupabaseConfigured()) {
        if (alive) {
          setHasSession(false);
          setReady(true);
        }
        return;
      }
      try {
        const supabase = tryCreateClient();
        const {
          data: { user },
        } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
        if (alive) {
          setHasSession(Boolean(user));
          setReady(true);
        }
      } catch {
        if (alive) {
          setHasSession(false);
          setReady(true);
        }
      }
    }
    void check();
    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      return;
    }

    const supabase = tryCreateClient();
    if (!supabase) {
      setError("Password reset needs the Scribble server.");
      return;
    }

    setPending(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });
      if (updateError) {
        setError(friendlyAuthError(updateError));
        return;
      }
      router.replace("/today");
      router.refresh();
    } catch (err) {
      setError(
        friendlyAuthError(err instanceof Error ? err : { message: "network" }),
      );
    } finally {
      setPending(false);
    }
  }

  if (!ready) {
    return <p className="font-sans text-sm text-muted">Checking your reset link…</p>;
  }

  if (!hasSession) {
    return (
      <div className="flex flex-col gap-3">
        <p className="font-sans text-sm text-tomato" role="alert">
          This reset link is missing or expired. Request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="font-sans text-sm text-tomato underline underline-offset-2"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <PasswordField
        id="password"
        label="New password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
      />
      <PasswordField
        id="confirmPassword"
        label="Confirm password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
      />

      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-sm bg-ink px-4 py-2 font-sans text-sm font-semibold text-card disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
