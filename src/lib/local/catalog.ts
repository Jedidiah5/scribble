"use client";

import { getDb, type LocalExerciseRow, type LocalFoodRow } from "@/lib/db/dexie";
import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";
import type { FoodSummary } from "@/lib/food/types";
import type { ExerciseSummary } from "@/lib/train/types";

function foodFromRow(row: LocalFoodRow): FoodSummary {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    aliases: row.aliases,
    region: row.region,
    source: row.source,
    confidence: row.confidence as FoodSummary["confidence"],
    kcal_per_100g: row.kcal_per_100g,
    protein_per_100g: row.protein_per_100g,
    carbs_per_100g: row.carbs_per_100g,
    fat_per_100g: row.fat_per_100g,
    fibre_per_100g: row.fibre_per_100g,
    is_recipe: row.is_recipe,
  };
}

function exerciseFromRow(row: LocalExerciseRow): ExerciseSummary {
  return {
    id: row.id,
    name: row.name,
    muscle_group: row.muscle_group,
    equipment: row.equipment,
    type: row.type,
    owner_id: row.owner_id,
  };
}

/** Seed the on-device exercise library once. */
export async function ensureLocalExercises(): Promise<void> {
  const db = getDb();
  const count = await db.localExercises.count();
  if (count > 0) return;
  const rows: LocalExerciseRow[] = EXERCISE_SEEDS.map((seed) => ({
    id: crypto.randomUUID(),
    name: seed.name,
    muscle_group: seed.muscle_group,
    equipment: seed.equipment,
    type: seed.type,
    owner_id: null,
  }));
  await db.localExercises.bulkPut(rows);
}

export async function saveLocalFood(
  food: FoodSummary & { ownerId: string | null; cooked_yield_g?: number | null },
): Promise<void> {
  await getDb().localFoods.put({
    id: food.id,
    ownerId: food.ownerId,
    name: food.name,
    brand: food.brand,
    aliases: food.aliases,
    region: food.region,
    source: food.source,
    confidence: food.confidence,
    kcal_per_100g: food.kcal_per_100g,
    protein_per_100g: food.protein_per_100g,
    carbs_per_100g: food.carbs_per_100g,
    fat_per_100g: food.fat_per_100g,
    fibre_per_100g: food.fibre_per_100g,
    is_recipe: food.is_recipe,
    cooked_yield_g: food.cooked_yield_g ?? null,
  });
}

export async function getLocalFood(id: string): Promise<FoodSummary | null> {
  const row = await getDb().localFoods.get(id);
  return row ? foodFromRow(row) : null;
}

export async function getLocalFoodYield(id: string): Promise<number | null> {
  const row = await getDb().localFoods.get(id);
  return row?.cooked_yield_g ?? null;
}

export async function searchLocalFoods(
  query: string,
  limit = 25,
): Promise<FoodSummary[]> {
  const rows = await getDb().localFoods.toArray();
  const q = query.trim().toLowerCase();
  const matched = q
    ? rows.filter(
        (row) =>
          row.name.toLowerCase().includes(q) ||
          row.aliases.some((alias) => alias.toLowerCase().includes(q)),
      )
    : rows;
  matched.sort((a, b) => a.name.localeCompare(b.name));
  return matched.slice(0, limit).map(foodFromRow);
}

export async function listLocalExercises(
  query = "",
): Promise<ExerciseSummary[]> {
  await ensureLocalExercises();
  const rows = await getDb().localExercises.toArray();
  const q = query.trim().toLowerCase();
  const matched = q
    ? rows.filter((row) => row.name.toLowerCase().includes(q))
    : rows;
  matched.sort((a, b) => a.name.localeCompare(b.name));
  return matched.slice(0, 80).map(exerciseFromRow);
}

export async function saveLocalExercise(
  exercise: ExerciseSummary,
): Promise<void> {
  await getDb().localExercises.put({
    id: exercise.id,
    name: exercise.name,
    muscle_group: exercise.muscle_group,
    equipment: exercise.equipment,
    type: exercise.type,
    owner_id: exercise.owner_id,
  });
}
