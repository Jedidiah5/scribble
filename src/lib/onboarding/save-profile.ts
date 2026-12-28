"use server";

import { randomUUID } from "node:crypto";

import { getServerAppUser } from "@/lib/auth/app-user-server";
import { tryCreateClient } from "@/lib/supabase/server";
import { PACE_KG_WEEK } from "@/lib/nutrition/targets";
import { onboardingDraftSchema } from "./schema";

export type SaveOnboardingResult =
  | { ok: true }
  | { ok: false; error: string };

export async function saveOnboardingProfile(
  raw: unknown,
): Promise<SaveOnboardingResult> {
  const parsed = onboardingDraftSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const draft = parsed.data;
  const user = await getServerAppUser();
  if (!user) {
    return { ok: false, error: "Not signed in" };
  }
  if (user.mode === "local") {
    return { ok: false, error: "Save this profile on this device." };
  }

  const supabase = await tryCreateClient();
  if (!supabase) {
    return { ok: false, error: "Scribble's server is not connected." };
  }

  const paceKgWeek =
    draft.goal === "maintain" || !draft.paceLabel
      ? null
      : PACE_KG_WEEK[draft.paceLabel];

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      display_name: draft.displayName,
      units: draft.units,
      sex: draft.sex,
      birth_date: draft.birthDate,
      height_cm: draft.heightCm,
      goal: draft.goal,
      use_for: draft.useFor,
      goal_weight_kg: draft.goal === "maintain" ? null : draft.goalWeightKg,
      pace_kg_week: paceKgWeek,
      activity_level: draft.activityLevel,
      training_days: draft.trainingDays,
      experience: draft.experience,
      target_mode: draft.targetMode,
      kcal_target: draft.kcalTarget,
      protein_g: draft.proteinG,
      carbs_g: draft.carbsG,
      fat_g: draft.fatG,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (profileError) {
    return { ok: false, error: profileError.message };
  }

  const today = new Date().toISOString().slice(0, 10);
  const { error: weightError } = await supabase.from("body_measurements").insert({
    id: randomUUID(),
    user_id: user.id,
    date: today,
    kind: "weight",
    value: draft.weightKg,
  });

  if (weightError) {
    return { ok: false, error: weightError.message };
  }

  if (draft.bodyFatPct != null) {
    const { error: bfError } = await supabase.from("body_measurements").insert({
      id: randomUUID(),
      user_id: user.id,
      date: today,
      kind: "body_fat",
      value: draft.bodyFatPct,
    });
    if (bfError) {
      return { ok: false, error: bfError.message };
    }
  }

  return { ok: true };
}
