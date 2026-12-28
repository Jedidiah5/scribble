"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb } from "@/lib/db/dexie";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  summarizeMuscleWeek,
  type MuscleWeekSummary,
  type WeeklySetInput,
} from "./muscle-week";

function windowStartISO(now = new Date()): string {
  return new Date(now.getTime() - 7 * 86_400_000).toISOString();
}

async function loadLocalWeeklySets(userId: string): Promise<WeeklySetInput[]> {
  const db = getDb();
  const start = windowStartISO();
  const workouts = (await db.localWorkouts.where("userId").equals(userId).toArray())
    .filter((row) => row.endedAt >= start);
  if (workouts.length === 0) return [];

  const endedById = new Map(workouts.map((row) => [row.id, row.endedAt]));
  const sets = await db.localWorkoutSets.where("userId").equals(userId).toArray();
  const exerciseIds = [...new Set(sets.map((row) => row.exerciseId))];
  const exercises = await db.localExercises.bulkGet(exerciseIds);
  const muscleById = new Map(
    exercises
      .filter((row): row is NonNullable<typeof row> => !!row)
      .map((row) => [row.id, row.muscle_group]),
  );

  const rows: WeeklySetInput[] = [];
  for (const set of sets) {
    const endedAt = endedById.get(set.workoutId);
    if (!endedAt) continue;
    rows.push({
      muscleGroup: muscleById.get(set.exerciseId) ?? null,
      completedAt: set.completedAt,
      isWarmup: set.isWarmup,
      endedAt,
    });
  }
  return rows;
}

async function loadRemoteWeeklySets(userId: string): Promise<WeeklySetInput[]> {
  const supabase = tryCreateClient();
  if (!supabase) return loadLocalWeeklySets(userId);

  const start = windowStartISO();
  const { data: workouts, error } = await supabase
    .from("workouts")
    .select("id, ended_at")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .not("ended_at", "is", null)
    .gte("ended_at", start);

  if (error) return loadLocalWeeklySets(userId);
  if (!workouts?.length) return [];

  const endedById = new Map(
    workouts.map((row) => [row.id, row.ended_at as string]),
  );
  const { data: sets, error: setError } = await supabase
    .from("workout_sets")
    .select(
      "workout_id, exercise_id, is_warmup, completed_at, exercises ( muscle_group )",
    )
    .in(
      "workout_id",
      workouts.map((row) => row.id),
    )
    .is("deleted_at", null);

  if (setError) return loadLocalWeeklySets(userId);

  return (sets ?? []).map((row) => {
    const exercise = row.exercises;
    const muscle =
      exercise && !Array.isArray(exercise)
        ? ((exercise as { muscle_group: string | null }).muscle_group ?? null)
        : null;
    return {
      muscleGroup: muscle,
      completedAt: row.completed_at,
      isWarmup: Boolean(row.is_warmup),
      endedAt: endedById.get(row.workout_id) ?? "",
    };
  });
}

/** Last 7 days of finished working sets, summarised onto the 3D figure. */
export async function loadMuscleWeekSummary(): Promise<MuscleWeekSummary> {
  const user = await getAppUser();
  if (!user) return summarizeMuscleWeek([]);

  const rows =
    user.mode === "local" || !canUseRemoteBackend()
      ? await loadLocalWeeklySets(user.id)
      : await loadRemoteWeeklySets(user.id);

  return summarizeMuscleWeek(rows);
}
