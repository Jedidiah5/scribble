"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isOAuthProviderOffMessage, loginOAuthOffPath } from "@/lib/auth/oauth";
import { tryCreateClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function destinationAfterSession(
  supabase: NonNullable<ReturnType<typeof tryCreateClient>>,
  next: string,
): Promise<string> {
  if (next === "/reset-password") return "/reset-password";

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "/login?error=auth";

  const { data: existing } = await supabase
    .from("profiles")
    .select("id, kcal_target, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!existing) {
    const displayName =
      (typeof user.user_metadata?.display_name === "string" &&
        user.user_metadata.display_name) ||
      (typeof user.user_metadata?.full_name === "string" &&
        user.user_metadata.full_name) ||
      (typeof user.user_metadata?.name === "string" &&
        user.user_metadata.name) ||
      null;
    await supabase.from("profiles").insert({
      id: user.id,
      display_name: displayName,
    });
  } else if (
    !existing.display_name &&
    typeof user.user_metadata?.display_name === "string"
  ) {
    await supabase
      .from("profiles")
      .update({ display_name: user.user_metadata.display_name })
      .eq("id", user.id);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("kcal_target")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.kcal_target == null) return "/onboarding";
  if (next && next !== "/onboarding") return next;
  return "/today";
}

export function CallbackClient({
  code,
  next,
  authError,
  authErrorDescription,
}: {
  code: string | null;
  next: string;
  authError: string | null;
  authErrorDescription: string | null;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("Signing you in…");

  useEffect(() => {
    let cancelled = false;

    async function finish() {
      if (authError) {
        if (!cancelled) {
          if (isOAuthProviderOffMessage(authErrorDescription ?? authError)) {
            setMessage("That sign-in isn't switched on yet.");
            router.replace(loginOAuthOffPath(null));
          } else {
            setMessage("That link did not work. Try logging in again.");
            router.replace("/login?error=auth");
          }
        }
        return;
      }

      if (!isSupabaseConfigured()) {
        if (!cancelled) {
          setMessage("The server is not connected. Continue on this device.");
          router.replace("/login?error=auth");
        }
        return;
      }

      const supabase = tryCreateClient();
      if (!supabase) {
        if (!cancelled) router.replace("/login?error=auth");
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!cancelled) {
          if (error) {
            setMessage("That link did not work. Try logging in again.");
            router.replace("/login?error=auth");
            return;
          }
          const dest = await destinationAfterSession(supabase, next);
          router.replace(dest);
        }
        return;
      }

      // Older magic / invite links without PKCE land with tokens in the URL hash.
      if (typeof window !== "undefined" && window.location.hash.length > 1) {
        const params = new URLSearchParams(window.location.hash.slice(1));
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");
        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (!cancelled) {
            if (error) {
              setMessage("That link did not work. Try logging in again.");
              router.replace("/login?error=auth");
              return;
            }
            const dest = await destinationAfterSession(supabase, next);
            router.replace(dest);
          }
          return;
        }
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const dest = await destinationAfterSession(supabase, next);
        if (!cancelled) router.replace(dest);
        return;
      }

      if (!cancelled) {
        setMessage("That link did not work. Try logging in again.");
        router.replace("/login?error=auth");
      }
    }

    void finish();
    return () => {
      cancelled = true;
    };
  }, [authError, authErrorDescription, code, next, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4">
      <p className="font-sans text-sm text-muted">{message}</p>
    </main>
  );
}
