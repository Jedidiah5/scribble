"use client";

import Dexie, { type EntityTable } from "dexie";

import type { ExerciseType } from "@/lib/train/types";

/** One working set in the active (local) session. */
export type ActiveSet = {
  id: string;
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  isWarmup: boolean;
  completedAt: string | null;
};

/** Exercise block inside the active session. */
export type ActiveExercise = {
  exerciseId: string;
  name: string;
  type: ExerciseType;
  targetSets: number | null;
  targetReps: number | null;
  restS: number | null;
  /** Previous session's last working set (for inline hints). */
  lastWeightKg: number | null;
  lastReps: number | null;
  sets: ActiveSet[];
};

/**
 * In-progress workout. Whole session lives in IndexedDB until finish.
 * `restEndsAt` is an absolute ISO timestamp (survives screen lock).
 */
export type ActiveWorkout = {
  id: string;
  userId: string;
  routineId: string | null;
  routineName: string | null;
  startedAt: string;
  restEndsAt: string | null;
  notes: string;
  exercises: ActiveExercise[];
};

class ScribbleDB extends Dexie {
  activeWorkout!: EntityTable<ActiveWorkout, "id">;

  constructor() {
    super("scribble");
    this.version(1).stores({
      activeWorkout: "id, userId, startedAt",
    });
  }
}

let db: ScribbleDB | null = null;

export function getDb(): ScribbleDB {
  if (typeof window === "undefined") {
    throw new Error("Dexie is browser-only");
  }
  if (!db) db = new ScribbleDB();
  return db;
}
