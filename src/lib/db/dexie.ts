"use client";

import Dexie, { type EntityTable } from "dexie";

import type { LocalProfile } from "@/lib/auth/local-session";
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

/** One working set from the previous session of this exercise. */
export type PreviousSetHint = {
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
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
  /** Working sets from the last finished session, by set index. */
  previousSets?: PreviousSetHint[];
  /** Per-exercise note for this session. */
  notes?: string;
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

export type LocalProfileRow = {
  userId: string;
  profile: LocalProfile;
  updatedAt: string;
};

export type LocalFoodRow = {
  id: string;
  ownerId: string | null;
  name: string;
  brand: string | null;
  aliases: string[];
  region: string;
  source: string;
  confidence: string;
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  is_recipe: boolean;
  cooked_yield_g: number | null;
  barcode?: string | null;
  source_ref?: string | null;
};

export type LocalRecipeIngredientRow = {
  id: string;
  recipeFoodId: string;
  ingredientFoodId: string;
  grams: number;
  role: "oil" | "base" | "other" | null;
};

export type LocalPortionRow = {
  id: string;
  foodId: string;
  ownerId: string | null;
  unit_name: string;
  grams: number;
  calibrated: boolean;
};

export type LocalExerciseRow = {
  id: string;
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  type: ExerciseType;
  owner_id: string | null;
};

export type LocalRoutineRow = {
  id: string;
  userId: string;
  name: string;
  lines: {
    id: string;
    exercise_id: string;
    position: number;
    target_sets: number | null;
    target_reps: number | null;
    rest_s: number | null;
  }[];
};

export type LocalWorkoutRow = {
  id: string;
  userId: string;
  routineId: string | null;
  routineName: string | null;
  startedAt: string;
  endedAt: string;
  notes: string | null;
  estKcal: number | null;
};

export type LocalWorkoutSetRow = {
  id: string;
  workoutId: string;
  userId: string;
  exerciseId: string;
  exerciseName: string;
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  isWarmup: boolean;
  completedAt: string | null;
};

class ScribbleDB extends Dexie {
  activeWorkout!: EntityTable<ActiveWorkout, "id">;
  outbox!: EntityTable<OutboxEntry, "id">;
  syncMeta!: EntityTable<SyncMeta, "key">;
  foodLogs!: EntityTable<CachedFoodLog, "id">;
  bodyMeasurements!: EntityTable<CachedBodyMeasurement, "id">;
  dailySteps!: EntityTable<CachedDailySteps, "id">;
  localProfiles!: EntityTable<LocalProfileRow, "userId">;
  localFoods!: EntityTable<LocalFoodRow, "id">;
  localExercises!: EntityTable<LocalExerciseRow, "id">;
  localRoutines!: EntityTable<LocalRoutineRow, "id">;
  localWorkouts!: EntityTable<LocalWorkoutRow, "id">;
  localWorkoutSets!: EntityTable<LocalWorkoutSetRow, "id">;
  localRecipeIngredients!: EntityTable<LocalRecipeIngredientRow, "id">;
  localPortions!: EntityTable<LocalPortionRow, "id">;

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
    this.version(3).stores({
      activeWorkout: "id, userId, startedAt",
      outbox: "id, userId, table, entityId, queuedAt",
      syncMeta: "key",
      foodLogs: "id, userId, date, updatedAt",
      bodyMeasurements: "id, userId, date, kind, updatedAt",
      dailySteps: "id, userId, date, updatedAt",
      localProfiles: "userId",
      localFoods: "id, ownerId, name",
      localExercises: "id, owner_id, name",
      localRoutines: "id, userId, name",
      localWorkouts: "id, userId, endedAt",
      localWorkoutSets: "id, workoutId, userId, exerciseId",
    });
    this.version(4).stores({
      activeWorkout: "id, userId, startedAt",
      outbox: "id, userId, table, entityId, queuedAt",
      syncMeta: "key",
      foodLogs: "id, userId, date, updatedAt",
      bodyMeasurements: "id, userId, date, kind, updatedAt",
      dailySteps: "id, userId, date, updatedAt",
      localProfiles: "userId",
      localFoods: "id, ownerId, name",
      localExercises: "id, owner_id, name",
      localRoutines: "id, userId, name",
      localWorkouts: "id, userId, endedAt",
      localWorkoutSets: "id, workoutId, userId, exerciseId",
      localRecipeIngredients: "id, recipeFoodId, ingredientFoodId",
      localPortions: "id, foodId, ownerId",
    });
    this.version(5).stores({
      activeWorkout: "id, userId, startedAt",
      outbox: "id, userId, table, entityId, queuedAt",
      syncMeta: "key",
      foodLogs: "id, userId, date, updatedAt",
      bodyMeasurements: "id, userId, date, kind, updatedAt",
      dailySteps: "id, userId, date, updatedAt",
      localProfiles: "userId",
      localFoods: "id, ownerId, name, barcode, source_ref",
      localExercises: "id, owner_id, name",
      localRoutines: "id, userId, name",
      localWorkouts: "id, userId, endedAt",
      localWorkoutSets: "id, workoutId, userId, exerciseId",
      localRecipeIngredients: "id, recipeFoodId, ingredientFoodId",
      localPortions: "id, foodId, ownerId",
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
