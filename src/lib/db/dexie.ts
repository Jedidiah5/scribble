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

/** Tables that sync through the outbox. */
export type SyncTable =
  | "food_logs"
  | "body_measurements"
  | "daily_steps"
  | "workouts"
  | "workout_sets";

export type OutboxOp = "upsert" | "delete";

export type OutboxEntry = {
  /** Outbox row id (not the entity id). */
  id: string;
  userId: string;
  table: SyncTable;
  entityId: string;
  op: OutboxOp;
  /** Row payload for upsert, or { deleted_at, updated_at } for soft delete. */
  payload: Record<string, unknown>;
  /** Client clock used for last-write-wins. */
  updatedAt: string;
  queuedAt: string;
  attempts: number;
  lastError: string | null;
};

export type SyncMeta = {
  key: string;
  lastPulledAt: string;
};

/** Cached food log for offline reads. */
export type CachedFoodLog = {
  id: string;
  userId: string;
  date: string;
  meal: string;
  food_id: string | null;
  grams: number;
  portion_label: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  food_name: string | null;
  food_confidence: string | null;
  updatedAt: string;
  deletedAt: string | null;
};

export type CachedBodyMeasurement = {
  id: string;
  userId: string;
  date: string;
  kind: string;
  value: number;
  updatedAt: string;
  deletedAt: string | null;
};

export type CachedDailySteps = {
  id: string;
  userId: string;
  date: string;
  steps: number;
  source: string | null;
  updatedAt: string;
  deletedAt: string | null;
};

class ScribbleDB extends Dexie {
  activeWorkout!: EntityTable<ActiveWorkout, "id">;
  outbox!: EntityTable<OutboxEntry, "id">;
  syncMeta!: EntityTable<SyncMeta, "key">;
  foodLogs!: EntityTable<CachedFoodLog, "id">;
  bodyMeasurements!: EntityTable<CachedBodyMeasurement, "id">;
  dailySteps!: EntityTable<CachedDailySteps, "id">;

  constructor() {
    super("scribble");
    this.version(1).stores({
      activeWorkout: "id, userId, startedAt",
    });
    this.version(2).stores({
      activeWorkout: "id, userId, startedAt",
      outbox: "id, userId, table, entityId, queuedAt",
      syncMeta: "key",
      foodLogs: "id, userId, date, updatedAt",
      bodyMeasurements: "id, userId, date, kind, updatedAt",
      dailySteps: "id, userId, date, updatedAt",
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
