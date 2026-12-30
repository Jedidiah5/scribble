"use client";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/client";
import { isLocalModeActive, readLocalUserId } from "./local-session-client";

export type AppUser = {
  id: string;
  mode: "local" | "remote";
};

/** Signed-in user from Local Mode cookie or Supabase Auth. */
export async function getAppUser(): Promise<AppUser | null> {
  const localId = readLocalUserId();
  if (localId) return { id: localId, mode: "local" };

  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = tryCreateClient();
    if (!supabase) return null;
    // The saved session is enough to know whose data to ask for. The database
    // checks the token itself on every read and write.
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return { id: user.id, mode: "remote" };
  } catch {
    return null;
  }
}

/** True when writes should talk to Supabase instead of staying on-device. */
export function canUseRemoteBackend(): boolean {
  return isSupabaseConfigured() && !isLocalModeActive();
}
