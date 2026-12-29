"use client";

import { getAppUser } from "@/lib/auth/app-user";
import { isLocalModeActive, readLocalProfile } from "@/lib/auth/local-session-client";
import { tryCreateClient } from "@/lib/supabase/client";
import { figureSex, type FigureSex } from "./figure-sex";

/** Profile sex from Dexie in Local Mode, otherwise the signed-in profile. */
export async function loadFigureSex(
  fallback: string | null = null,
): Promise<FigureSex> {
  if (isLocalModeActive()) {
    const profile = await readLocalProfile();
    return figureSex(profile.sex ?? fallback);
  }

  const user = await getAppUser();
  if (!user) return figureSex(fallback);

  try {
    const supabase = tryCreateClient();
    if (!supabase) return figureSex(fallback);
    const { data } = await supabase
      .from("profiles")
      .select("sex")
      .eq("id", user.id)
      .maybeSingle();
    return figureSex(data?.sex ?? fallback);
  } catch {
    return figureSex(fallback);
  }
}
