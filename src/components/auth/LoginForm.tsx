"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { friendlyAuthError } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/safe-next";
import { signInSchema, signUpSchema } from "@/lib/auth/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";
import { BlobMascot } from "@/components/three/BlobMascot";
import { Segmented } from "@/components/ui/Segmented";
import { LocalModeButton } from "./LocalModeButton";
import { OAuthButtons } from "./OAuthButtons";
import { PasswordField } from "./PasswordField";

type Mode = "signin" | "signup";

const MODES = [
  { id: "signin", label: "Sign in" },
  { id: "signup", label: "Create account" },
] as const;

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
    <div className="stagger flex flex-col gap-5">
      <header className="text-center">
        <BlobMascot
          mode="welcome"
          happiness={0.72}
          className="relative mx-auto size-36"
        />
        <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-[-0.035em] text-ink">
          {mode === "signup" ? "Join Scribble" : "Welcome back"}
        </h1>
        <p className="mt-1 text-[15px] text-muted">Eat. Lift. Scribble.</p>
      </header>

      <div className="surface flex flex-col gap-4 p-5">
      <Segmented
        label="Account"
        options={MODES}
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
          setMessage(null);
        }}
        onCard
      />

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
              className="field min-h-12 rounded-2xl px-4 py-2"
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
            className="field min-h-12 rounded-2xl px-4 py-2"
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
              className="font-medium text-ink"
            >
              Forgot password?
            </Link>
            {" "}
            Also sets one if you used a magic link.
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
          className="min-h-13 rounded-full bg-ink px-4 py-2 text-base font-semibold text-card disabled:opacity-60"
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
        <span className="h-px flex-1 bg-line" />
        <span className="font-sans text-sm text-muted">
          or
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <OAuthButtons key={mode} nextPath={nextPath} />
      <LocalModeButton />
      </div>
    </div>
  );
}
