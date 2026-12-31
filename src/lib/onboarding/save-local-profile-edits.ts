"use client";

import {
  readLocalProfile,
  writeLocalProfile,
} from "@/lib/auth/local-session-client";
import { profileEditsSchema } from "./profile-edits-schema";

export async function saveLocalProfileEdits(
  raw: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = profileEditsSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const current = await readLocalProfile();
  const edits = parsed.data;
  await writeLocalProfile({
    ...current,
    display_name: edits.displayName,
    goal: edits.goal,
    use_for: edits.useFor ?? current.use_for,
    units: edits.units,
    kcal_target: edits.kcalTarget,
    protein_g: edits.proteinG,
    carbs_g: edits.carbsG,
    fat_g: edits.fatG,
    sex: edits.sex ?? current.sex,
    birth_date: edits.birthDate ?? current.birth_date,
    height_cm: edits.heightCm ?? current.height_cm,
    latest_weight_kg: edits.weightKg ?? current.latest_weight_kg,
    activity_level: edits.activityLevel ?? current.activity_level,
    pace_kg_week: edits.paceKgWeek ?? current.pace_kg_week,
  });
  return { ok: true };
}
