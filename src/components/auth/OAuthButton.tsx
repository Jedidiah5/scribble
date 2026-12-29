"use client";

import { useState } from "react";

import { friendlyAuthError } from "@/lib/auth/errors";
import {
  oauthCallbackUrl,
  oauthNeedsServerMessage,
  oauthProviderLabel,
  oauthReadyResponseSchema,
  oauthStartFailedMessage,
  type OAuthProvider,
} from "@/lib/auth/oauth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";
import { AppleMark } from "./AppleMark";
import { GoogleMark } from "./GoogleMark";

export function OAuthButton({
  provider,
  nextPath,
}: {
  provider: OAuthProvider;
  nextPath: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const configured = isSupabaseConfigured();
  const label = oauthProviderLabel(provider);

  async function onClick() {
    setError(null);
    if (!configured) {
      setError(oauthNeedsServerMessage(provider));
      return;
    }
    const supabase = tryCreateClient();
    if (!supabase) {
      setError(oauthNeedsServerMessage(provider));
      return;
    }

    setPending(true);
    try {
      const readyResponse = await fetch(
        `/api/auth/oauth-ready?provider=${provider}`,
      );
      const readyJson: unknown = await readyResponse.json();
      const ready = oauthReadyResponseSchema.safeParse(readyJson);
      if (!ready.success) {
        setError(oauthStartFailedMessage(provider));
        setPending(false);
        return;
      }
      if (!ready.data.ready) {
        setError(ready.data.message ?? oauthStartFailedMessage(provider));
        setPending(false);
        return;
      }

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: oauthCallbackUrl(window.location.origin, nextPath),
        },
      });
      if (oauthError) {
        setError(
          friendlyAuthError(oauthError, oauthStartFailedMessage(provider)),
        );
        setPending(false);
      }
    } catch (err) {
      setError(
        friendlyAuthError(
          err instanceof Error ? err : { message: "network" },
          oauthStartFailedMessage(provider),
        ),
      );
      setPending(false);
    }
  }

  const isApple = provider === "apple";

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={pending}
        className={
          isApple
            ? "flex min-h-13 w-full items-center justify-center gap-3 rounded-full bg-ink px-4 py-2 font-sans text-base font-semibold text-card disabled:opacity-60"
            : "flex min-h-13 w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-card px-4 py-2 font-sans text-base font-semibold text-ink disabled:opacity-60"
        }
      >
        {isApple ? (
          <AppleMark className="size-5 shrink-0" />
        ) : (
          <GoogleMark className="size-5 shrink-0" />
        )}
        {pending ? `Opening ${label}…` : `Continue with ${label}`}
      </button>
      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function OAuthButtons({ nextPath }: { nextPath: string }) {
  return (
    <div className="flex flex-col gap-3">
      <OAuthButton provider="google" nextPath={nextPath} />
      <OAuthButton provider="apple" nextPath={nextPath} />
    </div>
  );
}
