import type { ActiveWorkout } from "@/lib/db/dexie";

/** Fold per-exercise notes into the session notes saved on finish. */
export function notesForFinishedWorkout(workout: ActiveWorkout): string {
  const blocks = workout.exercises
    .map((ex) => {
      const note = ex.notes?.trim();
      return note ? `${ex.name}: ${note}` : null;
    })
    .filter((line): line is string => line != null);
  return [workout.notes.trim(), ...blocks].filter(Boolean).join("\n\n");
}
