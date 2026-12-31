"use server";

import { getServerAppUser } from "@/lib/auth/app-user-server";
import { tryCreateClient } from "@/lib/supabase/server";
import { profileEditsSchema } from "./profile-edits-schema";

export type SaveProfileEditsResult =
  | { ok: true }
  | { ok: false; error: string };

export async function saveRemoteProfileEdits(
  raw: unknown,
): Promise<SaveProfileEditsResult> {
  const parsed = profileEditsSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await getServerAppUser();
  if (!user) return { ok: false, error: "Not signed in" };
  if (user.mode === "local") {
    return { ok: false, error: "Save this profile on this device." };
  }

  const supabase = await tryCreateClient();
  if (!supabase) {
    return { ok: false, error: "Scribble's server is not connected." };
  }

  const edits = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: edits.displayName,
      goal: edits.goal,
      use_for: edits.useFor,
      units: edits.units,
      kcal_target: edits.kcalTarget,
      protein_g: edits.proteinG,
      carbs_g: edits.carbsG,
      fat_g: edits.fatG,
      sex: edits.sex ?? undefined,
      birth_date: edits.birthDate ?? undefined,
      height_cm: edits.heightCm ?? undefined,
      activity_level: edits.activityLevel ?? undefined,
      pace_kg_week: edits.paceKgWeek ?? undefined,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
