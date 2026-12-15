"use client";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { estimateWorkoutKcal } from "@/lib/nutrition/burn";
import { randomUUID } from "@/lib/id";
import { createClient } from "@/lib/supabase/client";
import { clearActiveWorkout } from "./session";
import { sessionVolumeKg } from "./volume";

export type FinishWorkoutResult =
  | {
      ok: true;
      workoutId: string;
      volumeKg: number;
      estKcal: number;
      durationHours: number;
    }
  | { ok: false; error: string };

/**
 * Persist finished session to Supabase, then clear Dexie.
 * Single write entry point until the M17 outbox lands.
 */
export async function finishWorkout(
  workout: ActiveWorkout,
  opts?: { weightKg?: number | null },
): Promise<FinishWorkoutResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  if (user.id !== workout.userId) {
    return { ok: false, error: "Session user mismatch" };
  }

  const endedAt = new Date();
  const startedAt = new Date(workout.startedAt);
  const durationHours = Math.max(
    0,
    (endedAt.getTime() - startedAt.getTime()) / 3_600_000,
  );

  let weightKg = opts?.weightKg ?? null;
  if (weightKg == null) {
    const { data: weightRow } = await supabase
      .from("body_measurements")
      .select("value")
      .eq("user_id", user.id)
      .eq("kind", "weight")
      .is("deleted_at", null)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle();
    weightKg = weightRow?.value != null ? Number(weightRow.value) : null;
  }

  // Fallback if no logged weight yet — burn stays 0 rather than inventing
  const estKcal =
    weightKg != null && weightKg > 0
      ? Math.round(estimateWorkoutKcal({ weightKg, hours: durationHours }))
      : 0;

  const volumeKg = Math.round(sessionVolumeKg(workout));

  const { error: wError } = await supabase.from("workouts").insert({
    id: workout.id,
    user_id: user.id,
    routine_id: workout.routineId,
    started_at: workout.startedAt,
    ended_at: endedAt.toISOString(),
    notes: workout.notes.trim() || null,
    est_kcal: estKcal,
  });
  if (wError) return { ok: false, error: wError.message };

  const setRows = workout.exercises.flatMap((ex) =>
    ex.sets
      .filter((s) => s.completedAt)
      .map((s) => ({
        id: s.id || randomUUID(),
        workout_id: workout.id,
        exercise_id: ex.exerciseId,
        set_index: s.setIndex,
        weight_kg: s.weightKg,
        reps: s.reps,
        rpe: s.rpe,
        is_warmup: s.isWarmup,
        completed_at: s.completedAt,
      })),
  );

  if (setRows.length > 0) {
    const { error: sError } = await supabase
      .from("workout_sets")
      .insert(setRows);
    if (sError) {
      await supabase.from("workouts").delete().eq("id", workout.id);
      return { ok: false, error: sError.message };
    }
  }

  await clearActiveWorkout(user.id);

  return {
    ok: true,
    workoutId: workout.id,
    volumeKg,
    estKcal,
    durationHours,
  };
}
