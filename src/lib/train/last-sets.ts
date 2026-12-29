"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb, type PreviousSetHint } from "@/lib/db/dexie";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  pickLatestSessionSets,
  type PreviousSetRow,
} from "./previous-sets";

export type LastSetHint = {
  weightKg: number | null;
  reps: number | null;
};

export type { PreviousSetHint };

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

/** Working sets from the last finished session of each exercise. */
export async function fetchLastSessionSets(
  exerciseIds: string[],
): Promise<Map<string, PreviousSetHint[]>> {
  if (exerciseIds.length === 0) return new Map();

  const user = await getAppUser();
  if (!user) return new Map();

  if (!canUseRemoteBackend()) {
    const [sets, workouts] = await Promise.all([
      getDb().localWorkoutSets.where("userId").equals(user.id).toArray(),
      getDb().localWorkouts.where("userId").equals(user.id).toArray(),
    ]);
    const ended = new Map(workouts.map((row) => [row.id, row.endedAt]));
    const rows: PreviousSetRow[] = [];
    for (const row of sets) {
      const endedAt = ended.get(row.workoutId);
      if (!endedAt) continue;
      rows.push({
        exerciseId: row.exerciseId,
        workoutId: row.workoutId,
        setIndex: row.setIndex,
        weightKg: row.weightKg,
        reps: row.reps,
        completedAt: row.completedAt,
        isWarmup: row.isWarmup,
        endedAt,
      });
    }
    return pickLatestSessionSets(rows, exerciseIds);
  }

  const supabase = tryCreateClient();
  if (!supabase) return new Map();

  const { data: workouts, error: wError } = await supabase
    .from("workouts")
    .select("id, ended_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .not("ended_at", "is", null)
    .order("ended_at", { ascending: false })
    .limit(40);

  if (wError || !workouts?.length) return new Map();

  const ended = new Map(
    workouts.map((row) => [row.id as string, row.ended_at as string]),
  );
  const workoutIds = workouts.map((row) => row.id);
  const { data: sets, error: sError } = await supabase
    .from("workout_sets")
    .select(
      "workout_id, exercise_id, set_index, weight_kg, reps, completed_at, is_warmup",
    )
    .in("workout_id", workoutIds)
    .in("exercise_id", exerciseIds)
    .is("deleted_at", null);

  if (sError || !sets) return new Map();

  const rows: PreviousSetRow[] = [];
  for (const row of sets) {
    const endedAt = ended.get(row.workout_id);
    if (!endedAt) continue;
    rows.push({
      exerciseId: row.exercise_id,
      workoutId: row.workout_id,
      setIndex: row.set_index,
      weightKg: row.weight_kg != null ? Number(row.weight_kg) : null,
      reps: row.reps,
      completedAt: row.completed_at,
      isWarmup: Boolean(row.is_warmup),
      endedAt,
    });
  }
  return pickLatestSessionSets(rows, exerciseIds);
}
