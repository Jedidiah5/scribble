"use client";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { enqueue, enqueueAndFlush, flushOutbox } from "@/lib/db/sync";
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
 * Persist finished session via Dexie outbox, then clear the active session.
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
  if (weightKg == null && navigator.onLine) {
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
  const updatedAt = endedAt.toISOString();

  await enqueueAndFlush({
    userId: user.id,
    table: "workouts",
    entityId: workout.id,
    op: "upsert",
    payload: {
      id: workout.id,
      user_id: user.id,
      routine_id: workout.routineId,
      started_at: workout.startedAt,
      ended_at: updatedAt,
      notes: workout.notes.trim() || null,
      est_kcal: estKcal,
      updated_at: updatedAt,
      deleted_at: null,
    },
    updatedAt,
  });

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
        updated_at: updatedAt,
        deleted_at: null,
      })),
  );

  for (const setRow of setRows) {
    await enqueue({
      userId: user.id,
      table: "workout_sets",
      entityId: setRow.id,
      op: "upsert",
      payload: setRow,
      updatedAt,
    });
  }
  await flushOutbox();
  await clearActiveWorkout(user.id);

  return {
    ok: true,
    workoutId: workout.id,
    volumeKg,
    estKcal,
    durationHours,
  };
}
