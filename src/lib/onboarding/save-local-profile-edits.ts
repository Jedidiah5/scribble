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
    units: edits.units,
    kcal_target: edits.kcalTarget,
    protein_g: edits.proteinG,
    carbs_g: edits.carbsG,
    fat_g: edits.fatG,
  });
  return { ok: true };
}
