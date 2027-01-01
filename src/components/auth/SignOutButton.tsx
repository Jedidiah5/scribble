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
          const { error } = await supabase.auth.signOut();
          // No connection: at least this phone must forget the account.
          if (error) await supabase.auth.signOut({ scope: "local" });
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
      className="inline-flex min-h-13 items-center text-left text-[17px] font-medium text-tomato disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
