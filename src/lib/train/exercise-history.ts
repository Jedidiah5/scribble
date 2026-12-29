"use client";

import { getAppUser } from "@/lib/auth/app-user";
import { getDb } from "@/lib/db/dexie";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { tryCreateClient } from "@/lib/supabase/client";
import { fetchExerciseProgress, type ExerciseProgressPoint } from "./history";

export type ExerciseHistorySession = {
  workoutId: string;
  date: string;
  sets: { setIndex: number; weightKg: number | null; reps: number | null }[];
};

export async function fetchExerciseHistory(
  exerciseId: string,
): Promise<ExerciseHistorySession[]> {
  const user = await getAppUser();
  if (!user) return [];

  if (!canUseRemoteBackend()) {
    const sets = await getDb()
      .localWorkoutSets.where("exerciseId")
      .equals(exerciseId)
      .filter((row) => row.userId === user.id && !row.isWarmup)
      .toArray();
    const workouts = await getDb()
      .localWorkouts.where("userId")
      .equals(user.id)
      .toArray();
    const ended = new Map(workouts.map((row) => [row.id, row.endedAt]));
    const grouped = new Map<string, ExerciseHistorySession>();
    for (const row of sets) {
      const date = ended.get(row.workoutId);
      if (!date) continue;
      let session = grouped.get(row.workoutId);
      if (!session) {
        session = { workoutId: row.workoutId, date: date.slice(0, 10), sets: [] };
        grouped.set(row.workoutId, session);
      }
      session.sets.push({
        setIndex: row.setIndex,
        weightKg: row.weightKg,
        reps: row.reps,
      });
    }
    const sessions = [...grouped.values()];
    for (const session of sessions) {
      session.sets.sort((a, b) => a.setIndex - b.setIndex);
    }
    sessions.sort((a, b) => b.date.localeCompare(a.date));
    return sessions;
  }

  const progress = await fetchExerciseProgress(exerciseId, 40);
  const supabase = tryCreateClient();
  if (!supabase) {
    return progress.points.map((point) => sessionFromPoint(point));
  }
  const sessions: ExerciseHistorySession[] = [];
  for (const point of [...progress.points].reverse()) {
    const { data } = await supabase
      .from("workout_sets")
      .select("set_index, weight_kg, reps, is_warmup, completed_at")
      .eq("workout_id", point.workoutId)
      .eq("exercise_id", exerciseId)
      .is("deleted_at", null)
      .order("set_index");
    sessions.push({
      workoutId: point.workoutId,
      date: point.date,
      sets: (data ?? [])
        .filter((row) => !row.is_warmup && row.completed_at)
        .map((row) => ({
          setIndex: row.set_index,
          weightKg: row.weight_kg != null ? Number(row.weight_kg) : null,
          reps: row.reps,
        })),
    });
  }
  return sessions;
}

function sessionFromPoint(point: ExerciseProgressPoint): ExerciseHistorySession {
  return {
    workoutId: point.workoutId,
    date: point.date,
    sets: [
      {
        setIndex: 0,
        weightKg: point.topSetKg,
        reps: point.topSetReps,
      },
    ],
  };
}
