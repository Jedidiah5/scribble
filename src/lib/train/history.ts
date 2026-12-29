"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb } from "@/lib/db/dexie";
import { estimateOneRm } from "@/lib/nutrition/onerm";
import { tryCreateClient } from "@/lib/supabase/client";

export type WorkoutHistoryItem = {
  id: string;
  routineName: string | null;
  startedAt: string;
  endedAt: string;
  estKcal: number | null;
  setCount: number;
  volumeKg: number;
};

export type WorkoutSetDetail = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
  isWarmup: boolean;
  completedAt: string | null;
};

export type ExerciseProgressPoint = {
  date: string;
  workoutId: string;
  topSetKg: number;
  topSetReps: number;
  estOneRmKg: number;
  volumeKg: number;
};

function n(v: number | string | null | undefined): number | null {
  if (v == null) return null;
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : null;
}

/** Finished workouts for the signed-in user, newest first. */
export async function listWorkoutHistory(
  limit = 40,
): Promise<WorkoutHistoryItem[]> {
  const user = await getAppUser();
  if (!user) return [];

  if (!canUseRemoteBackend()) {
    const workouts = await getDb()
      .localWorkouts.where("userId")
      .equals(user.id)
      .toArray();
    workouts.sort((a, b) => b.endedAt.localeCompare(a.endedAt));
    const sliced = workouts.slice(0, limit);
    const items: WorkoutHistoryItem[] = [];
    for (const w of sliced) {
      const sets = await getDb()
        .localWorkoutSets.where("workoutId")
        .equals(w.id)
        .toArray();
      let setCount = 0;
      let volumeKg = 0;
      for (const s of sets) {
        if (!s.completedAt || s.isWarmup) continue;
        setCount += 1;
        if (s.weightKg != null && s.reps != null) volumeKg += s.weightKg * s.reps;
      }
      items.push({
        id: w.id,
        routineName: w.routineName,
        startedAt: w.startedAt,
        endedAt: w.endedAt,
        estKcal: w.estKcal,
        setCount,
        volumeKg: Math.round(volumeKg),
      });
    }
    return items;
  }

  const supabase = tryCreateClient();
  if (!supabase) return [];

  const { data: workouts, error } = await supabase
    .from("workouts")
    .select("id, started_at, ended_at, est_kcal, routine_id, routines ( name )")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .not("ended_at", "is", null)
    .order("ended_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  if (!workouts?.length) return [];

  const ids = workouts.map((w) => w.id);
  const { data: sets, error: sError } = await supabase
    .from("workout_sets")
    .select("workout_id, weight_kg, reps, is_warmup, completed_at")
    .in("workout_id", ids)
    .is("deleted_at", null);

  if (sError) throw new Error(sError.message);

  const byWorkout = new Map<string, { setCount: number; volumeKg: number }>();
  for (const id of ids) byWorkout.set(id, { setCount: 0, volumeKg: 0 });

  for (const row of sets ?? []) {
    if (!row.completed_at || row.is_warmup) continue;
    const agg = byWorkout.get(row.workout_id);
    if (!agg) continue;
    agg.setCount += 1;
    const w = n(row.weight_kg);
    const r = row.reps;
    if (w != null && r != null) agg.volumeKg += w * r;
  }

  return workouts.map((w) => {
    const routine = w.routines;
    const name =
      routine && !Array.isArray(routine)
        ? (routine as { name: string }).name
        : null;
    const agg = byWorkout.get(w.id) ?? { setCount: 0, volumeKg: 0 };
    return {
      id: w.id,
      routineName: name,
      startedAt: w.started_at,
      endedAt: w.ended_at!,
      estKcal: w.est_kcal != null ? Number(w.est_kcal) : null,
      setCount: agg.setCount,
      volumeKg: Math.round(agg.volumeKg),
    };
  });
}

/** Sets for one finished workout, ordered by exercise then set index. */
export async function fetchWorkoutSets(
  workoutId: string,
): Promise<WorkoutSetDetail[]> {
  if (!canUseRemoteBackend()) {
    const sets = await getDb()
      .localWorkoutSets.where("workoutId")
      .equals(workoutId)
      .toArray();
    sets.sort((a, b) => a.setIndex - b.setIndex);
    return sets.map((row) => ({
      id: row.id,
      exerciseId: row.exerciseId,
      exerciseName: row.exerciseName,
      setIndex: row.setIndex,
      weightKg: row.weightKg,
      reps: row.reps,
      isWarmup: row.isWarmup,
      completedAt: row.completedAt,
    }));
  }

  const supabase = tryCreateClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("workout_sets")
    .select(
      "id, exercise_id, set_index, weight_kg, reps, is_warmup, completed_at, exercises ( name )",
    )
    .eq("workout_id", workoutId)
    .is("deleted_at", null)
    .order("set_index");

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const ex = row.exercises;
    const name =
      ex && !Array.isArray(ex) ? (ex as { name: string }).name : "Exercise";
    return {
      id: row.id,
      exerciseId: row.exercise_id,
      exerciseName: name,
      setIndex: row.set_index,
      weightKg: n(row.weight_kg),
      reps: row.reps,
      isWarmup: row.is_warmup,
      completedAt: row.completed_at,
    };
  });
}

/**
 * Per-session series for one exercise: top set, e1RM, volume.
 * One point per finished workout that included the exercise.
 */
export async function fetchExerciseProgress(
  exerciseId: string,
  limit = 30,
): Promise<{ name: string; points: ExerciseProgressPoint[] }> {
  const user = await getAppUser();
  if (!user) return { name: "Exercise", points: [] };

  if (!canUseRemoteBackend()) {
    const exercise = await getDb().localExercises.get(exerciseId);
    const sets = await getDb()
      .localWorkoutSets.where("exerciseId")
      .equals(exerciseId)
      .filter((s) => s.userId === user.id)
      .toArray();
    const workouts = await getDb()
      .localWorkouts.where("userId")
      .equals(user.id)
      .toArray();
    const endedById = new Map(workouts.map((w) => [w.id, w.endedAt]));
    type Agg = {
      topSetKg: number;
      topSetReps: number;
      estOneRmKg: number;
      volumeKg: number;
    };
    const byWorkout = new Map<string, Agg>();
    for (const row of sets) {
      if (!row.completedAt || row.isWarmup) continue;
      if (row.weightKg == null || row.reps == null || row.reps <= 0) continue;
      let agg = byWorkout.get(row.workoutId);
      if (!agg) {
        agg = { topSetKg: 0, topSetReps: 0, estOneRmKg: 0, volumeKg: 0 };
        byWorkout.set(row.workoutId, agg);
      }
      agg.volumeKg += row.weightKg * row.reps;
      const e1 = estimateOneRm(row.weightKg, row.reps);
      if (e1 >= agg.estOneRmKg) agg.estOneRmKg = e1;
      if (
        row.weightKg > agg.topSetKg ||
        (row.weightKg === agg.topSetKg && row.reps > agg.topSetReps)
      ) {
        agg.topSetKg = row.weightKg;
        agg.topSetReps = row.reps;
      }
    }
    const points: ExerciseProgressPoint[] = [];
    for (const [workoutId, agg] of byWorkout) {
      const ended = endedById.get(workoutId);
      if (!ended) continue;
      points.push({
        date: ended.slice(0, 10),
        workoutId,
        topSetKg: agg.topSetKg,
        topSetReps: agg.topSetReps,
        estOneRmKg: Math.round(agg.estOneRmKg * 10) / 10,
        volumeKg: Math.round(agg.volumeKg),
      });
    }
    points.sort((a, b) => a.date.localeCompare(b.date));
    return { name: exercise?.name ?? "Exercise", points: points.slice(-limit) };
  }

  const supabase = tryCreateClient();
  if (!supabase) return { name: "Exercise", points: [] };

  const { data: exercise } = await supabase
    .from("exercises")
    .select("name")
    .eq("id", exerciseId)
    .maybeSingle();

  const { data: workouts, error: wError } = await supabase
    .from("workouts")
    .select("id, ended_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .not("ended_at", "is", null)
    .order("ended_at", { ascending: true })
    .limit(80);

  if (wError) throw new Error(wError.message);
  if (!workouts?.length) {
    return { name: exercise?.name ?? "Exercise", points: [] };
  }

  const workoutIds = workouts.map((w) => w.id);
  const endedById = new Map(
    workouts.map((w) => [w.id, w.ended_at as string]),
  );

  const { data: sets, error: sError } = await supabase
    .from("workout_sets")
    .select("workout_id, weight_kg, reps, is_warmup, completed_at")
    .eq("exercise_id", exerciseId)
    .in("workout_id", workoutIds)
    .is("deleted_at", null);

  if (sError) throw new Error(sError.message);

  type Agg = {
    topSetKg: number;
    topSetReps: number;
    estOneRmKg: number;
    volumeKg: number;
  };
  const byWorkout = new Map<string, Agg>();

  for (const row of sets ?? []) {
    if (!row.completed_at || row.is_warmup) continue;
    const w = n(row.weight_kg);
    const r = row.reps;
    if (w == null || r == null || r <= 0) continue;

    let agg = byWorkout.get(row.workout_id);
    if (!agg) {
      agg = { topSetKg: 0, topSetReps: 0, estOneRmKg: 0, volumeKg: 0 };
      byWorkout.set(row.workout_id, agg);
    }
    agg.volumeKg += w * r;
    const e1 = estimateOneRm(w, r);
    if (e1 >= agg.estOneRmKg) {
      agg.estOneRmKg = e1;
    }
    // Top set: heaviest load; tie-break higher reps
    if (
      w > agg.topSetKg ||
      (w === agg.topSetKg && r > agg.topSetReps)
    ) {
      agg.topSetKg = w;
      agg.topSetReps = r;
    }
  }

  const points: ExerciseProgressPoint[] = [];
  for (const [workoutId, agg] of byWorkout) {
    const ended = endedById.get(workoutId);
    if (!ended) continue;
    points.push({
      date: ended.slice(0, 10),
      workoutId,
      topSetKg: agg.topSetKg,
      topSetReps: agg.topSetReps,
      estOneRmKg: Math.round(agg.estOneRmKg * 10) / 10,
      volumeKg: Math.round(agg.volumeKg),
    });
  }

  points.sort((a, b) => a.date.localeCompare(b.date));
  return {
    name: exercise?.name ?? "Exercise",
    points: points.slice(-limit),
  };
}

/** Exercises the user has logged at least once (for chart picker). */
export async function listLoggedExercises(): Promise<
  { id: string; name: string }[]
> {
  const user = await getAppUser();
  if (!user) return [];

  if (!canUseRemoteBackend()) {
    const sets = await getDb()
      .localWorkoutSets.where("userId")
      .equals(user.id)
      .toArray();
    const map = new Map<string, string>();
    for (const row of sets) {
      if (row.isWarmup || map.has(row.exerciseId)) continue;
      map.set(row.exerciseId, row.exerciseName);
    }
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  const supabase = tryCreateClient();
  if (!supabase) return [];

  const { data: workouts } = await supabase
    .from("workouts")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .not("ended_at", "is", null)
    .limit(100);

  if (!workouts?.length) return [];

  const { data: sets, error } = await supabase
    .from("workout_sets")
    .select("exercise_id, exercises ( name )")
    .in(
      "workout_id",
      workouts.map((w) => w.id),
    )
    .is("deleted_at", null)
    .eq("is_warmup", false);

  if (error) throw new Error(error.message);

  const map = new Map<string, string>();
  for (const row of sets ?? []) {
    if (map.has(row.exercise_id)) continue;
    const ex = row.exercises;
    const name =
      ex && !Array.isArray(ex) ? (ex as { name: string }).name : "Exercise";
    map.set(row.exercise_id, name);
  }

  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
