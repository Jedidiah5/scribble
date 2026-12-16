"use client";

import { createClient } from "@/lib/supabase/client";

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

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return out;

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
