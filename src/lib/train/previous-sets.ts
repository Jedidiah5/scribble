import type { PreviousSetHint } from "@/lib/db/dexie";

export type PreviousSetRow = {
  exerciseId: string;
  workoutId: string;
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
  completedAt: string | null;
  isWarmup: boolean;
  endedAt: string;
};

/**
 * Working sets from the most recently finished session of each exercise.
 */
export function pickLatestSessionSets(
  rows: PreviousSetRow[],
  exerciseIds: string[],
): Map<string, PreviousSetHint[]> {
  const wanted = new Set(exerciseIds);
  const latestWorkout = new Map<string, { workoutId: string; endedAt: string }>();

  for (const row of rows) {
    if (!wanted.has(row.exerciseId)) continue;
    if (!row.completedAt || row.isWarmup) continue;
    const current = latestWorkout.get(row.exerciseId);
    if (!current || row.endedAt > current.endedAt) {
      latestWorkout.set(row.exerciseId, {
        workoutId: row.workoutId,
        endedAt: row.endedAt,
      });
    }
  }

  const out = new Map<string, PreviousSetHint[]>();
  for (const row of rows) {
    const latest = latestWorkout.get(row.exerciseId);
    if (!latest || latest.workoutId !== row.workoutId) continue;
    if (!row.completedAt || row.isWarmup) continue;
    const list = out.get(row.exerciseId) ?? [];
    list.push({
      setIndex: row.setIndex,
      weightKg: row.weightKg,
      reps: row.reps,
    });
    out.set(row.exerciseId, list);
  }

  for (const [exerciseId, list] of out) {
    list.sort((a, b) => a.setIndex - b.setIndex);
    out.set(exerciseId, list);
  }
  return out;
}

/** Input seed for one new set. History fills that index only. */
export function seedForSetIndex(
  setIndex: number,
  previousSets: PreviousSetHint[] | undefined,
  fallback?: { weightKg: number | null; reps: number | null },
): { weightKg: number | null; reps: number | null } | undefined {
  const match = previousSets?.find((row) => row.setIndex === setIndex);
  if (match) return { weightKg: match.weightKg, reps: match.reps };
  if (previousSets && previousSets.length > 0) return undefined;
  return fallback;
}

export function previousSetForIndex(
  previousSets: PreviousSetHint[] | undefined,
  setIndex: number,
  fallback?: { weightKg: number | null; reps: number | null },
): PreviousSetHint | null {
  const match = previousSets?.find((row) => row.setIndex === setIndex);
  if (match) return match;
  if (
    fallback &&
    (fallback.weightKg != null || fallback.reps != null) &&
    (!previousSets || previousSets.length === 0)
  ) {
    return {
      setIndex,
      weightKg: fallback.weightKg,
      reps: fallback.reps,
    };
  }
  return null;
}
