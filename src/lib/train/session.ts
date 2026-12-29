"use client";

import {
  getDb,
  type ActiveExercise,
  type ActiveSet,
  type ActiveWorkout,
  type PreviousSetHint,
} from "@/lib/db/dexie";
import { randomUUID } from "@/lib/id";
import type { RoutineSummary } from "./types";
import { fetchLastSessionSets, fetchLastWorkingSets } from "./last-sets";
import { seedForSetIndex } from "./previous-sets";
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
  previousSets?: PreviousSetHint[],
): ActiveSet[] {
  const count = Math.max(1, targetSets ?? 3);
  return Array.from({ length: count }, (_, i) =>
    emptySet(i, seedForSetIndex(i, previousSets, seed)),
  );
}

function seedFromPrevious(
  previous: PreviousSetHint[] | undefined,
  fallback?: LastSeed,
): LastSeed | undefined {
  const first = previous?.[0];
  if (first && (first.weightKg != null || first.reps != null)) {
    return { weightKg: first.weightKg, reps: first.reps };
  }
  return fallback;
}

function lastHintFromPrevious(
  previous: PreviousSetHint[] | undefined,
  fallback?: LastSeed,
): LastSeed {
  const last = previous?.[previous.length - 1];
  if (last) return { weightKg: last.weightKg, reps: last.reps };
  return fallback ?? { weightKg: null, reps: null };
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
  const [last, previous] = await Promise.all([
    fetchLastWorkingSets(exerciseIds),
    fetchLastSessionSets(exerciseIds),
  ]);

  const exercises: ActiveExercise[] = routine.lines.map((line) => {
    const hint = last.get(line.exercise_id);
    const previousSets = previous.get(line.exercise_id) ?? [];
    const fallback: LastSeed | undefined = hint
      ? { weightKg: hint.weightKg, reps: hint.reps }
      : undefined;
    const seed = seedFromPrevious(previousSets, fallback);
    const lastHint = lastHintFromPrevious(previousSets, fallback);
    return {
      exerciseId: line.exercise_id,
      name: line.exercises?.name ?? "Exercise",
      type: line.exercises?.type ?? "weight_reps",
      targetSets: line.target_sets,
      targetReps: line.target_reps,
      restS: line.rest_s,
      lastWeightKg: lastHint.weightKg,
      lastReps: lastHint.reps,
      previousSets,
      notes: "",
      sets: buildSets(line.target_sets, seed, previousSets),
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

  const [last, previous] = await Promise.all([
    fetchLastWorkingSets([exerciseId]),
    fetchLastSessionSets([exerciseId]),
  ]);
  const hint = last.get(exerciseId);
  const previousSets = previous.get(exerciseId) ?? [];
  const fallback: LastSeed | undefined = hint
    ? { weightKg: hint.weightKg, reps: hint.reps }
    : undefined;
  const seed = seedFromPrevious(previousSets, fallback);
  const lastHint = lastHintFromPrevious(previousSets, fallback);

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
        lastWeightKg: lastHint.weightKg,
        lastReps: lastHint.reps,
        previousSets,
        notes: "",
        sets: buildSets(3, seed, previousSets),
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

export async function updateExerciseNotes(
  workout: ActiveWorkout,
  exerciseId: string,
  notes: string,
): Promise<ActiveWorkout> {
  const next: ActiveWorkout = {
    ...workout,
    exercises: workout.exercises.map((ex) =>
      ex.exerciseId === exerciseId ? { ...ex, notes } : ex,
    ),
  };
  return saveActiveWorkout(next);
}

export async function setExerciseRestSeconds(
  workout: ActiveWorkout,
  exerciseId: string,
  restS: number,
): Promise<ActiveWorkout> {
  const next: ActiveWorkout = {
    ...workout,
    exercises: workout.exercises.map((ex) =>
      ex.exerciseId === exerciseId ? { ...ex, restS } : ex,
    ),
  };
  return saveActiveWorkout(next);
}

export async function removeExerciseFromSession(
  workout: ActiveWorkout,
  exerciseId: string,
): Promise<ActiveWorkout> {
  const next: ActiveWorkout = {
    ...workout,
    exercises: workout.exercises.filter((ex) => ex.exerciseId !== exerciseId),
  };
  return saveActiveWorkout(next);
}

export async function moveExerciseInSession(
  workout: ActiveWorkout,
  exerciseId: string,
  direction: -1 | 1,
): Promise<ActiveWorkout> {
  const index = workout.exercises.findIndex((ex) => ex.exerciseId === exerciseId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= workout.exercises.length) {
    return workout;
  }
  const exercises = [...workout.exercises];
  const [moved] = exercises.splice(index, 1);
  if (!moved) return workout;
  exercises.splice(target, 0, moved);
  return saveActiveWorkout({ ...workout, exercises });
}

export async function replaceExerciseInSession(
  workout: ActiveWorkout,
  exerciseId: string,
  nextExerciseId: string,
): Promise<ActiveWorkout> {
  if (exerciseId === nextExerciseId) return workout;
  if (workout.exercises.some((ex) => ex.exerciseId === nextExerciseId)) {
    throw new Error("That exercise is already in this workout");
  }

  const all = await listExercises();
  const found = all.find((row) => row.id === nextExerciseId);
  if (!found) throw new Error("Exercise not found");

  const current = workout.exercises.find((ex) => ex.exerciseId === exerciseId);
  if (!current) return workout;

  const [last, previous] = await Promise.all([
    fetchLastWorkingSets([nextExerciseId]),
    fetchLastSessionSets([nextExerciseId]),
  ]);
  const hint = last.get(nextExerciseId);
  const previousSets = previous.get(nextExerciseId) ?? [];
  const fallback: LastSeed | undefined = hint
    ? { weightKg: hint.weightKg, reps: hint.reps }
    : undefined;
  const seed = seedFromPrevious(previousSets, fallback);
  const lastHint = lastHintFromPrevious(previousSets, fallback);

  const next: ActiveWorkout = {
    ...workout,
    exercises: workout.exercises.map((ex) => {
      if (ex.exerciseId !== exerciseId) return ex;
      return {
        exerciseId: found.id,
        name: found.name,
        type: found.type,
        targetSets: current.targetSets,
        targetReps: current.targetReps,
        restS: current.restS,
        lastWeightKg: lastHint.weightKg,
        lastReps: lastHint.reps,
        previousSets,
        notes: current.notes ?? "",
        sets: buildSets(current.sets.length, seed, previousSets),
      };
    }),
  };
  return saveActiveWorkout(next);
}

/** Fill previous-set columns for sessions started before this layout. */
export async function hydratePreviousSets(
  workout: ActiveWorkout,
): Promise<ActiveWorkout> {
  const stored = await getDb().activeWorkout.get(workout.id);
  const base = stored ?? workout;
  const missing = base.exercises.filter((ex) => ex.previousSets == null);
  if (missing.length === 0) return base;
  const previous = await fetchLastSessionSets(
    missing.map((ex) => ex.exerciseId),
  );
  const next: ActiveWorkout = {
    ...base,
    exercises: base.exercises.map((ex) => {
      if (ex.previousSets != null) return ex;
      const previousSets = previous.get(ex.exerciseId) ?? [];
      const lastHint = lastHintFromPrevious(previousSets, {
        weightKg: ex.lastWeightKg,
        reps: ex.lastReps,
      });
      return {
        ...ex,
        previousSets,
        notes: ex.notes ?? "",
        lastWeightKg: lastHint.weightKg,
        lastReps: lastHint.reps,
      };
    }),
  };
  return saveActiveWorkout(next);
}
