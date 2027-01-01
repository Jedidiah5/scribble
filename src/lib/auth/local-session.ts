/** Cookie names for on-device Local Mode (no Supabase account). */

/** localStorage: the last day someone saw, so Today opens at once. */
export const LAST_DAY_KEY = "scribble-last-day";
export const LOCAL_SESSION_COOKIE = "scribble_local";
export const LOCAL_PROFILE_COOKIE = "scribble_local_profile";

export type LocalProfile = {
  display_name: string | null;
  units: "metric" | "imperial";
  height_cm: number | null;
  kcal_target: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  use_for: "food" | "gym" | "both" | null;
  goal: "lose" | "maintain" | "build" | "recomp" | null;
  target_mode: "fixed" | "dynamic";
  eat_back_pct: number;
  latest_weight_kg: number | null;
  sex: "male" | "female" | null;
  birth_date: string | null;
  activity_level:
    | "sedentary"
    | "light"
    | "moderate"
    | "active"
    | "very_active"
    | null;
  pace_kg_week: number | null;
  is_admin: false;
};

export const EMPTY_LOCAL_PROFILE: LocalProfile = {
  display_name: null,
  units: "metric",
  height_cm: null,
  kcal_target: null,
  protein_g: null,
  carbs_g: null,
  fat_g: null,
  use_for: null,
  goal: null,
  target_mode: "fixed",
  eat_back_pct: 50,
  latest_weight_kg: null,
  sex: null,
  birth_date: null,
  activity_level: null,
  pace_kg_week: null,
  is_admin: false,
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseLocalUserId(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export function parseLocalProfile(
  value: string | undefined | null,
): LocalProfile | null {
  if (!value) return null;
  try {
    const raw = JSON.parse(decodeURIComponent(value)) as Partial<LocalProfile>;
    if (!raw || typeof raw !== "object") return null;
    return {
      ...EMPTY_LOCAL_PROFILE,
      ...raw,
      is_admin: false,
      units: raw.units === "imperial" ? "imperial" : "metric",
      goal:
        raw.goal === "lose" ||
        raw.goal === "maintain" ||
        raw.goal === "build" ||
        raw.goal === "recomp"
          ? raw.goal
          : null,
      target_mode: raw.target_mode === "dynamic" ? "dynamic" : "fixed",
      sex: raw.sex === "male" || raw.sex === "female" ? raw.sex : null,
      birth_date:
        typeof raw.birth_date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(raw.birth_date)
          ? raw.birth_date
          : null,
      activity_level:
        raw.activity_level === "sedentary" ||
        raw.activity_level === "light" ||
        raw.activity_level === "moderate" ||
        raw.activity_level === "active" ||
        raw.activity_level === "very_active"
          ? raw.activity_level
          : null,
      pace_kg_week:
        typeof raw.pace_kg_week === "number" && Number.isFinite(raw.pace_kg_week)
          ? raw.pace_kg_week
          : null,
    };
  } catch {
    return null;
  }
}

export function serializeLocalProfile(profile: LocalProfile): string {
  return encodeURIComponent(JSON.stringify(profile));
}

export function localCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 365) {
  return {
    path: "/",
    sameSite: "lax" as const,
    maxAge: maxAgeSeconds,
  };
}
