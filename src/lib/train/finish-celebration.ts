import { estimateOneRm } from "@/lib/nutrition/onerm";
import type { ActiveWorkout } from "@/lib/db/dexie";
import type { MuscleMapGroup } from "./muscle-week";
import { toMuscleMapGroup } from "./muscle-week";

export type FinishCelebration = {
  muscle: MuscleMapGroup;
  isPr: boolean;
};

export function dominantMuscle(
  workout: ActiveWorkout,
  muscleByExerciseId: Map<string, string | null>,
): MuscleMapGroup {
  const counts = new Map<MuscleMapGroup, number>();
  for (const exercise of workout.exercises) {
    const group = toMuscleMapGroup(muscleByExerciseId.get(exercise.exerciseId));
    if (!group) continue;
    const done = exercise.sets.filter((set) => set.completedAt && !set.isWarmup)
      .length;
    counts.set(group, (counts.get(group) ?? 0) + Math.max(done, 1));
  }
  let best: MuscleMapGroup = "chest";
  let bestCount = -1;
  for (const [group, count] of counts) {
    if (count > bestCount) {
      best = group;
      bestCount = count;
    }
  }
  return best;
}

export function sessionBestOneRm(workout: ActiveWorkout): Map<string, number> {
  const best = new Map<string, number>();
  for (const exercise of workout.exercises) {
    let top = 0;
    for (const set of exercise.sets) {
      if (!set.completedAt || set.isWarmup) continue;
      if (set.weightKg == null || set.reps == null || set.reps <= 0) continue;
      top = Math.max(top, estimateOneRm(set.weightKg, set.reps));
    }
    if (top > 0) best.set(exercise.exerciseId, top);
  }
  return best;
}

export function beatPersonalRecord(
  sessionBest: Map<string, number>,
  previousBest: Map<string, number>,
): boolean {
  for (const [exerciseId, value] of sessionBest) {
    const prior = previousBest.get(exerciseId) ?? 0;
    if (value > prior + 0.05) return true;
  }
  return false;
}
