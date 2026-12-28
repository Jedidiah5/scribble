"use client";

import { useState } from "react";

import { friendlyAuthError } from "@/lib/auth/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";

export function GoogleButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const configured = isSupabaseConfigured();

  async function onClick() {
    setError(null);
    if (!configured) {
      setError("Google sign-in needs the Scribble server. Continue on this device for now.");
      return;
    }
    const supabase = tryCreateClient();
    if (!supabase) {
      setError("Google sign-in needs the Scribble server. Continue on this device for now.");
      return;
    }
    setPending(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) {
        setError(friendlyAuthError(oauthError, "Could not start Google sign-in."));
        setPending(false);
      }
    } catch (err) {
      setError(
        friendlyAuthError(
          err instanceof Error ? err : { message: "network" },
          "Could not start Google sign-in.",
        ),
      );
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={pending}
        className="min-h-11 rounded-full border border-black/[0.08] bg-card px-4 py-2 font-sans text-sm font-semibold text-ink disabled:opacity-60"
      >
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
