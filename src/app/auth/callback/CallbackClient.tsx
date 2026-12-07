"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function CallbackClient({
  code,
  next,
}: {
  code: string | null;
  next: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("Signing you in…");

  useEffect(() => {
    let cancelled = false;

    async function finish() {
      const supabase = createClient();

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!cancelled) {
          if (error) {
            setMessage("That link did not work. Try logging in again.");
            router.replace("/login?error=auth");
            return;
          }
          router.replace(next);
        }
        return;
      }

      // Invite / magic links without PKCE land with tokens in the URL hash.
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
            router.replace(next);
          }
          return;
        }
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
  }, [code, next, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4">
      <p className="font-sans text-sm text-muted">{message}</p>
    </main>
  );
}
