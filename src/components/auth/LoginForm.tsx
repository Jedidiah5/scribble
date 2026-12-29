"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { friendlyAuthError } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/safe-next";
import { signInSchema, signUpSchema } from "@/lib/auth/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";
import { Wordmark } from "@/components/brand/BrandMark";
import { BlobMascot } from "@/components/three/BlobMascot";
import { GoogleButton } from "./GoogleButton";
import { LocalModeButton } from "./LocalModeButton";
import { PasswordField } from "./PasswordField";

type Mode = "signin" | "signup";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode: Mode =
    searchParams.get("mode") === "signup" ? "signup" : "signin";
  const nextPath = safeNextPath(searchParams.get("next"), "/today");

  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const configured = isSupabaseConfigured();

  const switcher = useMemo(
    () => (
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
            setMessage(null);
          }}
          className={`min-h-11 rounded-full border border-black/[0.08] px-3 font-sans text-sm font-semibold whitespace-nowrap ${
            mode === "signin" ? "bg-ink text-card" : "bg-card text-ink"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
            setMessage(null);
          }}
          className={`min-h-11 rounded-full border border-black/[0.08] px-3 font-sans text-sm font-semibold whitespace-nowrap ${
            mode === "signup" ? "bg-ink text-card" : "bg-card text-ink"
          }`}
        >
          Create account
        </button>
      </div>
    ),
    [mode],
  );

  async function afterSession() {
    const supabase = tryCreateClient();
    if (!supabase) {
      router.replace("/onboarding");
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("kcal_target")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.kcal_target == null) {
      router.replace("/onboarding");
    } else {
      router.replace(nextPath === "/onboarding" ? "/today" : nextPath);
    }
    router.refresh();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    if (!configured) {
      setError(
        "Accounts need the Scribble server. Continue on this device for now.",
      );
      return;
    }

    const supabase = tryCreateClient();
    if (!supabase) {
      setError(
        "Accounts need the Scribble server. Continue on this device for now.",
      );
      return;
    }

    setPending(true);
    try {
      if (mode === "signup") {
        const parsed = signUpSchema.safeParse({ email, password, displayName });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: { display_name: parsed.data.displayName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) {
          setError(friendlyAuthError(signUpError));
          return;
        }
        if (data.user && (data.user.identities?.length ?? 0) === 0) {
          setError("That email already has an account. Sign in instead.");
          return;
        }
        if (data.session) {
          await afterSession();
          return;
        }
        setMessage(
          "Check your email to confirm your account, then come back and sign in.",
        );
        return;
      }

      const parsed = signInSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (signInError) {
        setError(friendlyAuthError(signInError));
        return;
      }
      await afterSession();
    } catch (err) {
      setError(
        friendlyAuthError(
          err instanceof Error ? err : { message: "network" },
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <Wordmark />
        <div className="mt-2">
          <BlobMascot
            mode="welcome"
            happiness={0.72}
            className="relative mx-auto h-24 w-full max-w-[11rem] sm:h-28"
          />
          <p className="text-center font-sans text-xs text-muted">
            Hi. Poke me if you like.
          </p>
        </div>
        <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight tabular-nums text-ink">
          {mode === "signup" ? "Join Scribble" : "Welcome back"}
        </h1>
        <p className="mt-2 font-sans text-sm text-muted">
          Sign in with email and password, Google, or continue on this device.
        </p>
      </header>

      <div className="flex flex-col gap-4 rounded-2xl border border-black/[0.08] bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      {switcher}

      <form onSubmit={onSubmit} className="flex flex-col gap-4">

        {mode === "signup" ? (
          <label className="flex flex-col gap-2 font-sans text-sm text-ink">
            Name
            <input
              type="text"
              name="displayName"
              autoComplete="nickname"
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ink"
            />
          </label>
        ) : null}

        <label className="flex flex-col gap-2 font-sans text-sm text-ink">
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ink"
          />
        </label>

        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
        />

        {mode === "signin" ? (
          <p className="font-sans text-sm text-muted">
            <Link
              href="/forgot-password"
              className="text-ink underline underline-offset-2"
            >
              Forgot password?
            </Link>
            {" · "}
            Used a magic link before? Set a password here.
          </p>
        ) : (
          <p className="font-sans text-sm text-muted">
            At least 8 characters. Anyone in the gym can join.
          </p>
        )}

        {error ? (
          <p className="font-sans text-sm text-tomato" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="font-sans text-sm text-ink" role="status">
            {message}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-full bg-ink px-4 py-2 font-sans text-sm font-semibold text-card disabled:opacity-60"
        >
          {pending
            ? mode === "signup"
              ? "Creating…"
              : "Signing in…"
            : mode === "signup"
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-ink/20" />
        <span className="font-sans text-xs uppercase tracking-widest text-muted">
          or
        </span>
        <span className="h-px flex-1 bg-ink/20" />
      </div>

      <GoogleButton />
      <LocalModeButton />
      </div>
    </div>
  );
}
