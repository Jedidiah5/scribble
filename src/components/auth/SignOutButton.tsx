"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clearLocalSession, isLocalModeActive } from "@/lib/auth/local-session-client";
import { tryCreateClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    try {
      if (!isLocalModeActive()) {
        const supabase = tryCreateClient();
        if (supabase) {
          await supabase.auth.signOut();
        }
      }
    } catch {
      // Still clear local state and leave.
    }
    try {
      await clearLocalSession();
    } catch {
      // Ignore IndexedDB failures while signing out.
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={pending}
      className="inline-flex min-h-11 items-center justify-center rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold shadow-[2px_2px_0_0_var(--ink)] disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
