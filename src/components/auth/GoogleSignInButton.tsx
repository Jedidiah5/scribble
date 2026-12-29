"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ensureRemoteProfile } from "@/lib/auth/ensure-profile";
import { friendlyAuthError } from "@/lib/auth/errors";
import {
  createGoogleNonce,
  getGoogleClientId,
  googleButtonWidth,
  loadGoogleIdentity,
  type GoogleAccountsId,
} from "@/lib/auth/google-identity";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";
import { GoogleMark } from "./GoogleMark";
import { OAuthButton } from "./OAuthButton";

export function GoogleSignInButton({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const hostRef = useRef<HTMLDivElement>(null);
  const nonceRef = useRef<string | null>(null);
  const apiRef = useRef<GoogleAccountsId | null>(null);
  const [mode, setMode] = useState<"loading" | "gis" | "fallback">(
    isSupabaseConfigured() ? "loading" : "fallback",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    let cancelled = false;
    const host = hostRef.current;

    async function start() {
      try {
        const api = await loadGoogleIdentity();
        const { nonce, hashedNonce } = await createGoogleNonce();
        if (cancelled || !host) return;

        nonceRef.current = nonce;
        apiRef.current = api;
        api.initialize({
          client_id: getGoogleClientId(),
          nonce: hashedNonce,
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true,
          context: "signin",
          // Chrome can use the browser account sheet. Safari keeps the button popup.
          use_fedcm_for_button: true,
          callback: (response) => {
            void finish(response.credential);
          },
        });
        render(api, host);
        setMode("gis");
      } catch {
        if (!cancelled) setMode("fallback");
      }
    }

    async function finish(credential: string | undefined) {
      if (!credential) {
        setError("Google did not return a sign-in token. Try again.");
        return;
      }
      const rawNonce = nonceRef.current;
      const supabase = tryCreateClient();
      if (!rawNonce || !supabase) {
        setError(
          "Google sign-in needs the Scribble server. Continue on this device for now.",
        );
        return;
      }

      setPending(true);
      setError(null);
      try {
        const { error: signInError } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: credential,
          nonce: rawNonce,
        });
        if (signInError) {
          setError(
            friendlyAuthError(signInError, "Could not finish Google sign-in."),
          );
          setPending(false);
          return;
        }

        await ensureRemoteProfile(supabase);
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
      } catch (err) {
        setError(
          friendlyAuthError(
            err instanceof Error ? err : { message: "network" },
            "Could not finish Google sign-in.",
          ),
        );
        setPending(false);
      }
    }

    let renderedWidth = 0;
    function render(api: GoogleAccountsId, parent: HTMLElement) {
      const width = googleButtonWidth(parent.clientWidth);
      if (width === renderedWidth && parent.childElementCount > 0) return;
      renderedWidth = width;
      parent.replaceChildren();
      api.renderButton(parent, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        logo_alignment: "left",
        width,
        locale: "en",
      });
    }

    const observer =
      host &&
      new ResizeObserver(() => {
        const api = apiRef.current;
        if (!api || !hostRef.current) return;
        render(api, hostRef.current);
      });
    if (host && observer) observer.observe(host);

    void start();
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [nextPath, router]);

  if (mode === "fallback") {
    return <OAuthButton provider="google" nextPath={nextPath} />;
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative min-h-13 w-full">
        {mode === "loading" ? (
          <div className="flex min-h-13 w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-card px-4 py-2 font-sans text-base font-semibold text-ink">
            <GoogleMark className="size-5 shrink-0" />
            Continue with Google
          </div>
        ) : null}
        <div
          ref={hostRef}
          className={
            mode === "gis"
              ? "flex min-h-13 w-full items-center justify-center"
              : "pointer-events-none absolute inset-0 opacity-0"
          }
          aria-busy={pending}
        />
      </div>
      {pending ? (
        <p className="font-sans text-sm text-muted" role="status">
          Signing in with Google…
        </p>
      ) : null}
      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
