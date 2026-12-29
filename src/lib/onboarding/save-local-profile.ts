"use client";

import { cacheBodyMeasurement } from "@/lib/db/sync";
import { randomUUID } from "@/lib/id";
import {
  readLocalProfile,
  readLocalUserId,
  writeLocalProfile,
} from "@/lib/auth/local-session-client";
import { PACE_KG_WEEK } from "@/lib/nutrition/targets";
import { onboardingDraftSchema } from "./schema";
import type { SaveOnboardingResult } from "./save-profile";

export async function saveLocalOnboardingProfile(
  raw: unknown,
): Promise<SaveOnboardingResult> {
  const parsed = onboardingDraftSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const userId = readLocalUserId();
  if (!userId) return { ok: false, error: "Not signed in" };

  const draft = parsed.data;
  const current = await readLocalProfile();
  await writeLocalProfile({
    ...current,
    display_name: draft.displayName,
    units: draft.units,
    height_cm: draft.heightCm,
    kcal_target: draft.kcalTarget,
    protein_g: draft.proteinG,
    carbs_g: draft.carbsG,
    fat_g: draft.fatG,
    use_for: draft.useFor,
    goal: draft.goal,
    target_mode: draft.targetMode,
    eat_back_pct: current.eat_back_pct,
    latest_weight_kg: draft.weightKg,
    sex: draft.sex,
    birth_date: draft.birthDate,
    activity_level: draft.activityLevel,
    pace_kg_week:
      draft.goal === "maintain" || !draft.paceLabel
        ? 0
        : PACE_KG_WEEK[draft.paceLabel],
    is_admin: false,
  });

  const today = new Date().toISOString().slice(0, 10);
  const updatedAt = new Date().toISOString();
  await cacheBodyMeasurement({
    id: randomUUID(),
    userId,
    date: today,
    kind: "weight",
    value: draft.weightKg,
    updatedAt,
    deletedAt: null,
  });

  if (draft.bodyFatPct != null) {
    await cacheBodyMeasurement({
      id: randomUUID(),
      userId,
      date: today,
      kind: "body_fat",
      value: draft.bodyFatPct,
      updatedAt,
      deletedAt: null,
    });
  }

  return { ok: true };
}
