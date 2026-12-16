import type { ActiveExercise, ActiveWorkout } from "@/lib/db/dexie";

/** Working-set volume (kg × reps), warmups excluded. */
export function exerciseVolumeKg(exercise: ActiveExercise): number {
  let total = 0;
  for (const set of exercise.sets) {
    if (set.isWarmup || !set.completedAt) continue;
    if (set.weightKg == null || set.reps == null) continue;
    total += set.weightKg * set.reps;
  }
  return total;
}

export function sessionVolumeKg(workout: ActiveWorkout): number {
  return workout.exercises.reduce((sum, ex) => sum + exerciseVolumeKg(ex), 0);
}

export function completedSetCount(workout: ActiveWorkout): number {
  let n = 0;
  for (const ex of workout.exercises) {
    for (const set of ex.sets) {
      if (set.completedAt && !set.isWarmup) n += 1;
    }
  }
  return n;
}
