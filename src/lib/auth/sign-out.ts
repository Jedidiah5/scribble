"use client";

import { clearLocalSession, isLocalModeActive } from "@/lib/auth/local-session-client";
import { tryCreateClient } from "@/lib/supabase/client";

/** Forgets the account on this phone. Never throws, so the caller can always leave. */
export async function signOutHere(): Promise<void> {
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
}
