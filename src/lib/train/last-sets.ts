"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb } from "@/lib/db/dexie";
import { tryCreateClient } from "@/lib/supabase/client";

export type LastSetHint = {
  weightKg: number | null;
  reps: number | null;
};

/**
 * Last completed working set per exercise for this user (most recent first).
 */
export async function fetchLastWorkingSets(
  exerciseIds: string[],
): Promise<Map<string, LastSetHint>> {
  const out = new Map<string, LastSetHint>();
  if (exerciseIds.length === 0) return out;

  const user = await getAppUser();
  if (!user) return out;

  if (!canUseRemoteBackend()) {
    const sets = await getDb()
      .localWorkoutSets.where("userId")
      .equals(user.id)
      .toArray();
    sets.sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
    for (const row of sets) {
      if (!exerciseIds.includes(row.exerciseId)) continue;
      if (!row.completedAt || row.isWarmup) continue;
      if (out.has(row.exerciseId)) continue;
      out.set(row.exerciseId, {
        weightKg: row.weightKg,
        reps: row.reps,
      });
    }
    return out;
  }

  const supabase = tryCreateClient();
  if (!supabase) return out;

  const { data: workouts, error: wError } = await supabase
    .from("workouts")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .not("ended_at", "is", null)
    .order("ended_at", { ascending: false })
    .limit(40);

  if (wError || !workouts?.length) return out;

  const workoutIds = workouts.map((w) => w.id);
  const { data: sets, error: sError } = await supabase
    .from("workout_sets")
    .select("exercise_id, weight_kg, reps, completed_at, is_warmup")
    .in("workout_id", workoutIds)
    .in("exercise_id", exerciseIds)
    .is("deleted_at", null)
    .eq("is_warmup", false)
    .not("completed_at", "is", null)
    .order("completed_at", { ascending: false });

  if (sError || !sets) return out;

  for (const row of sets) {
    if (out.has(row.exercise_id)) continue;
    out.set(row.exercise_id, {
      weightKg: row.weight_kg != null ? Number(row.weight_kg) : null,
      reps: row.reps,
    });
  }
  return out;
}
