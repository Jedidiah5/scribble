"use client";

import { getAppUser } from "@/lib/auth/app-user";
import {
  readLocalProfile,
  writeLocalProfile,
} from "@/lib/auth/local-session-client";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  profileUnitsFromWeight,
  type WeightUnit,
} from "@/lib/nutrition/units";

/** Persist kg/lb preference on the local profile and, when signed in, Supabase. */
export async function savePreferredWeightUnit(
  unit: WeightUnit,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const units = profileUnitsFromWeight(unit);

  if (user.mode === "local") {
    const profile = await readLocalProfile();
    await writeLocalProfile({ ...profile, units });
    return { ok: true };
  }

  const supabase = tryCreateClient();
  if (!supabase) {
    const profile = await readLocalProfile();
    await writeLocalProfile({ ...profile, units });
    return { ok: true };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ units, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function readPreferredWeightUnit(): Promise<WeightUnit> {
  const user = await getAppUser();
  if (!user) return "kg";
  if (user.mode === "local") {
    const profile = await readLocalProfile();
    return profile.units === "imperial" ? "lb" : "kg";
  }
  const supabase = tryCreateClient();
  if (!supabase) {
    const profile = await readLocalProfile();
    return profile.units === "imperial" ? "lb" : "kg";
  }
  const { data } = await supabase
    .from("profiles")
    .select("units")
    .eq("id", user.id)
    .maybeSingle();
  return data?.units === "imperial" ? "lb" : "kg";
}
