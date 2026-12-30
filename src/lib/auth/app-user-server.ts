import { cacheLife } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { tryCreateClient } from "@/lib/supabase/server";
import { checkSession } from "./session-check";
import {
  EMPTY_LOCAL_PROFILE,
  LOCAL_PROFILE_COOKIE,
  LOCAL_SESSION_COOKIE,
  parseLocalProfile,
  parseLocalUserId,
  type LocalProfile,
} from "./local-session";

export type ServerAppUser = {
  id: string;
  mode: "local" | "remote";
};

export type ServerProfile = {
  display_name: string | null;
  units: string | null;
  height_cm: number | null;
  kcal_target: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  use_for: string | null;
  goal: string | null;
  target_mode: string | null;
  eat_back_pct: number | null;
  sex: string | null;
  birth_date: string | null;
  activity_level: string | null;
  pace_kg_week: number | null;
  is_admin: boolean;
};

export async function getLocalSessionFromCookies(): Promise<{
  userId: string;
  profile: LocalProfile;
} | null> {
  const store = await cookies();
  const userId = parseLocalUserId(store.get(LOCAL_SESSION_COOKIE)?.value);
  if (!userId) return null;
  const profile =
    parseLocalProfile(store.get(LOCAL_PROFILE_COOKIE)?.value) ??
    EMPTY_LOCAL_PROFILE;
  return { userId, profile };
}

/** Once per request, however many layouts and pages ask. */
export const getServerAppUser = cache(async (): Promise<ServerAppUser | null> => {
  const local = await getLocalSessionFromCookies();
  if (local) return { id: local.userId, mode: "local" };

  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await tryCreateClient();
    if (!supabase) return null;
    const session = await checkSession(supabase);
    return session.status === "in"
      ? { id: session.userId, mode: "remote" }
      : null;
  } catch {
    return null;
  }
});

/** `loaded` is false when the server did not answer, so callers can tell that from "no profile yet". */
export const loadServerProfile = cache(async (
  user: ServerAppUser,
): Promise<{ loaded: boolean; profile: ServerProfile | null }> => {
  if (user.mode === "local") {
    const local = await getLocalSessionFromCookies();
    const profile = local?.profile ?? EMPTY_LOCAL_PROFILE;
    return { loaded: true, profile: {
      display_name: profile.display_name,
      units: profile.units,
      height_cm: profile.height_cm,
      kcal_target: profile.kcal_target,
      protein_g: profile.protein_g,
      carbs_g: profile.carbs_g,
      fat_g: profile.fat_g,
      use_for: profile.use_for,
      goal: profile.goal,
      target_mode: profile.target_mode,
      eat_back_pct: profile.eat_back_pct,
      sex: profile.sex,
      birth_date: profile.birth_date,
      activity_level: profile.activity_level,
      pace_kg_week: profile.pace_kg_week,
      is_admin: false,
    } };
  }

  try {
    const supabase = await tryCreateClient();
    if (!supabase) return { loaded: false, profile: null };
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "display_name, units, height_cm, kcal_target, protein_g, carbs_g, fat_g, use_for, goal, target_mode, eat_back_pct, is_admin, sex, birth_date, activity_level, pace_kg_week",
      )
      .eq("id", user.id)
      .maybeSingle();
    if (error) return { loaded: false, profile: null };
    if (!data) return { loaded: true, profile: null };
    return { loaded: true, profile: {
      display_name: data.display_name,
      units: data.units,
      height_cm: data.height_cm != null ? Number(data.height_cm) : null,
      kcal_target: data.kcal_target != null ? Number(data.kcal_target) : null,
      protein_g: data.protein_g != null ? Number(data.protein_g) : null,
      carbs_g: data.carbs_g != null ? Number(data.carbs_g) : null,
      fat_g: data.fat_g != null ? Number(data.fat_g) : null,
      use_for: data.use_for,
      goal: data.goal,
      target_mode: data.target_mode,
      eat_back_pct: data.eat_back_pct != null ? Number(data.eat_back_pct) : null,
      sex: data.sex,
      birth_date: data.birth_date,
      activity_level: data.activity_level,
      pace_kg_week: data.pace_kg_week != null ? Number(data.pace_kg_week) : null,
      is_admin: Boolean(data.is_admin),
    } };
  } catch {
    return { loaded: false, profile: null };
  }
});

export async function getServerProfile(
  user: ServerAppUser,
): Promise<ServerProfile | null> {
  return (await loadServerProfile(user)).profile;
}

export async function getServerLatestWeight(
  user: ServerAppUser,
): Promise<number | null> {
  if (user.mode === "local") {
    const local = await getLocalSessionFromCookies();
    return local?.profile.latest_weight_kg ?? null;
  }

  try {
    const supabase = await tryCreateClient();
    if (!supabase) return null;
    const { data } = await supabase
      .from("body_measurements")
      .select("value")
      .eq("user_id", user.id)
      .eq("kind", "weight")
      .is("deleted_at", null)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle();
    return data?.value != null ? Number(data.value) : null;
  } catch {
    return null;
  }
}

/** Kept by this browser only, for as long as a preloaded tab stays usable. */
const PAGE_STALE_SECONDS = 300;

/**
 * User and profile for a page. "private" keeps the result out of any shared
 * cache but lets the app preload whole tabs, so a tap opens them at once.
 */
export async function loadPageUser(): Promise<{
  user: ServerAppUser | null;
  loaded: boolean;
  profile: ServerProfile | null;
}> {
  "use cache: private";
  const user = await getServerAppUser();
  const { loaded, profile } = user
    ? await loadServerProfile(user)
    : { loaded: false, profile: null };
  cacheLife({ stale: loaded ? PAGE_STALE_SECONDS : 0 });
  return { user, loaded, profile };
}

/** Latest weight for a preloaded page. Short-lived, because people log it there. */
export async function loadPageWeight(user: ServerAppUser): Promise<number | null> {
  "use cache: private";
  cacheLife({ stale: 60 });
  return getServerLatestWeight(user);
}
