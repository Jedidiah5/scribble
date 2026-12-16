"use client";

import {
  getDb,
  type ActiveExercise,
  type ActiveSet,
  type ActiveWorkout,
} from "@/lib/db/dexie";
import { randomUUID } from "@/lib/id";
import type { RoutineSummary } from "./types";
import { fetchLastWorkingSets } from "./last-sets";
import { listExercises } from "./exercises";

function emptySet(setIndex: number, seed?: LastSeed): ActiveSet {
  return {
    id: randomUUID(),
    setIndex,
    weightKg: seed?.weightKg ?? null,
    reps: seed?.reps ?? null,
    rpe: null,
    isWarmup: false,
    completedAt: null,
  };
}

type LastSeed = { weightKg: number | null; reps: number | null };

function buildSets(
  targetSets: number | null,
  seed?: LastSeed,
): ActiveSet[] {
  const count = Math.max(1, targetSets ?? 3);
  return Array.from({ length: count }, (_, i) => emptySet(i, seed));
}

/** Current in-progress session for this user, if any. */
export async function getActiveWorkout(
  userId: string,
): Promise<ActiveWorkout | null> {
  const rows = await getDb()
    .activeWorkout.where("userId")
    .equals(userId)
    .toArray();
  return rows[0] ?? null;
}

async function replaceActive(workout: ActiveWorkout): Promise<ActiveWorkout> {
  const db = getDb();
  const existing = await db.activeWorkout
    .where("userId")
    .equals(workout.userId)
    .toArray();
  await db.transaction("rw", db.activeWorkout, async () => {
    for (const row of existing) {
      if (row.id !== workout.id) await db.activeWorkout.delete(row.id);
    }
    await db.activeWorkout.put(workout);
  });
  return workout;
}

export async function saveActiveWorkout(
  workout: ActiveWorkout,
): Promise<ActiveWorkout> {
  await getDb().activeWorkout.put(workout);
  return workout;
}

export async function clearActiveWorkout(userId: string): Promise<void> {
  const db = getDb();
  const rows = await db.activeWorkout.where("userId").equals(userId).toArray();
  await db.transaction("rw", db.activeWorkout, async () => {
    for (const row of rows) await db.activeWorkout.delete(row.id);
  });
}

/** Start a blank session (optionally one exercise). */
export async function startEmptyWorkout(
  userId: string,
): Promise<ActiveWorkout> {
  const workout: ActiveWorkout = {
    id: randomUUID(),
    userId,
    routineId: null,
    routineName: null,
    startedAt: new Date().toISOString(),
    restEndsAt: null,
    notes: "",
    exercises: [],
  };
  return replaceActive(workout);
}

/** Start from a routine, pre-filling sets and last-time hints. */
export async function startRoutineWorkout(
  userId: string,
  routine: RoutineSummary,
): Promise<ActiveWorkout> {
  const exerciseIds = routine.lines.map((l) => l.exercise_id);
  const last = await fetchLastWorkingSets(exerciseIds);

  const exercises: ActiveExercise[] = routine.lines.map((line) => {
    const hint = last.get(line.exercise_id);
    const seed: LastSeed | undefined = hint
      ? { weightKg: hint.weightKg, reps: hint.reps }
      : undefined;
    return {
      exerciseId: line.exercise_id,
      name: line.exercises?.name ?? "Exercise",
      type: line.exercises?.type ?? "weight_reps",
      targetSets: line.target_sets,
      targetReps: line.target_reps,
      restS: line.rest_s,
      lastWeightKg: hint?.weightKg ?? null,
      lastReps: hint?.reps ?? null,
      sets: buildSets(line.target_sets, seed),
    };
  });

  const workout: ActiveWorkout = {
    id: randomUUID(),
    userId,
    routineId: routine.id,
    routineName: routine.name,
    startedAt: new Date().toISOString(),
    restEndsAt: null,
    notes: "",
    exercises,
  };
  return replaceActive(workout);
}

export async function addExerciseToSession(
  workout: ActiveWorkout,
  exerciseId: string,
): Promise<ActiveWorkout> {
  if (workout.exercises.some((e) => e.exerciseId === exerciseId)) {
    return workout;
  }

  const all = await listExercises();
  const found = all.find((e) => e.id === exerciseId);
  if (!found) throw new Error("Exercise not found");

  const last = await fetchLastWorkingSets([exerciseId]);
  const hint = last.get(exerciseId);
  const seed: LastSeed | undefined = hint
      ? { weightKg: hint.weightKg, reps: hint.reps }
      : undefined;

  const next: ActiveWorkout = {
    ...workout,
    exercises: [
      ...workout.exercises,
      {
        exerciseId: found.id,
        name: found.name,
        type: found.type,
        targetSets: 3,
        targetReps: null,
        restS: 120,
        lastWeightKg: hint?.weightKg ?? null,
        lastReps: hint?.reps ?? null,
        sets: buildSets(3, seed),
      },
    ],
  };
  return saveActiveWorkout(next);
}

export async function updateSet(
  workout: ActiveWorkout,
  exerciseId: string,
  setId: string,
  patch: Partial<Pick<ActiveSet, "weightKg" | "reps" | "rpe" | "isWarmup">>,
): Promise<ActiveWorkout> {
  const next: ActiveWorkout = {
    ...workout,
    exercises: workout.exercises.map((ex) => {
      if (ex.exerciseId !== exerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
      };
    }),
  };
  return saveActiveWorkout(next);
}

export async function completeSet(
  workout: ActiveWorkout,
  exerciseId: string,
  setId: string,
): Promise<ActiveWorkout> {
  const exercise = workout.exercises.find((e) => e.exerciseId === exerciseId);
  const set = exercise?.sets.find((s) => s.id === setId);
  if (!exercise || !set) return workout;
  if (set.reps == null || (exercise.type === "weight_reps" && set.weightKg == null)) {
    throw new Error("Enter weight and reps before completing the set");
  }

  let next = await updateSet(workout, exerciseId, setId, {});
  next = {
    ...next,
    exercises: next.exercises.map((ex) => {
      if (ex.exerciseId !== exerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          s.id === setId
            ? { ...s, completedAt: new Date().toISOString() }
            : s,
        ),
      };
    }),
    restEndsAt:
      exercise.restS && exercise.restS > 0
        ? new Date(Date.now() + exercise.restS * 1000).toISOString()
        : next.restEndsAt,
  };
  return saveActiveWorkout(next);
}

export async function addSetToExercise(
  workout: ActiveWorkout,
  exerciseId: string,
): Promise<ActiveWorkout> {
  const next: ActiveWorkout = {
    ...workout,
    exercises: workout.exercises.map((ex) => {
      if (ex.exerciseId !== exerciseId) return ex;
      const last = ex.sets[ex.sets.length - 1];
      const seed: LastSeed | undefined = last
        ? { weightKg: last.weightKg, reps: last.reps }
        : ex.lastWeightKg != null || ex.lastReps != null
          ? { weightKg: ex.lastWeightKg, reps: ex.lastReps }
          : undefined;
      return {
        ...ex,
        sets: [...ex.sets, emptySet(ex.sets.length, seed)],
      };
    }),
  };
  return saveActiveWorkout(next);
}

export async function clearRestTimer(
  workout: ActiveWorkout,
): Promise<ActiveWorkout> {
  return saveActiveWorkout({ ...workout, restEndsAt: null });
}

export async function setRestSeconds(
  workout: ActiveWorkout,
  seconds: number,
): Promise<ActiveWorkout> {
  return saveActiveWorkout({
    ...workout,
    restEndsAt: new Date(Date.now() + seconds * 1000).toISOString(),
  });
}
