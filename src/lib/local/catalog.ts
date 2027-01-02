"use client";

import {
  getDb,
  type LocalExerciseRow,
  type LocalFoodRow,
  type LocalPortionRow,
  type LocalRecipeIngredientRow,
} from "@/lib/db/dexie";
import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";
import { foodName } from "@/lib/food/product-name";
import type { FoodPortion, FoodSummary, LastLog } from "@/lib/food/types";
import type { RecipeIngredientLine } from "@/lib/food/recipe";
import type { ExerciseSummary } from "@/lib/train/types";
import { readCountry } from "@/lib/profile/country";
import type { CatalogFood, CatalogPortion } from "./catalog-data";
import { homeRegions, listOf, listsFor, loadCountryList } from "./country-foods";
import countryVersions from "./data/country-versions.json";
import catalog from "./data/version.json";
import { rankLocalFoods } from "./search-rank";

/** Holds the version, so a phone that already has the foods still gets new ones. */
const FOOD_SEED_KEY = `localFoodCatalog:${catalog.version}`;
const EXERCISE_SEED_KEY = "localExerciseCatalog";

function foodFromRow(row: LocalFoodRow): FoodSummary {
  return {
    id: row.id,
    name: foodName(row),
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

async function markSeeded(key: string): Promise<void> {
  await getDb().syncMeta.put({
    key,
    lastPulledAt: new Date().toISOString(),
  });
}

async function isSeeded(key: string): Promise<boolean> {
  const row = await getDb().syncMeta.get(key);
  return row != null;
}

const toFoodRow = (food: CatalogFood): LocalFoodRow => ({
  id: food.id,
  ownerId: null,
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
  cooked_yield_g: food.cooked_yield_g,
  barcode: null,
  source_ref: food.source_ref,
});

const toPortionRow = (portion: CatalogPortion): LocalPortionRow => ({
  id: portion.id,
  foodId: portion.foodId,
  ownerId: null,
  unit_name: portion.unit_name,
  grams: portion.grams,
  calibrated: portion.calibrated,
});

/** The extra foods for where they live. Kept if they move, so old entries still open. */
async function seedCountryFoods(): Promise<void> {
  const db = getDb();
  for (const list of listsFor(readCountry())) {
    const key = `localFoodCatalog:${list}:${countryVersions[list]}`;
    if (await isSeeded(key)) continue;
    const { foods, portions } = await loadCountryList(list);
    await db.transaction("rw", db.localFoods, db.localPortions, db.syncMeta, async () => {
      await db.localFoods.bulkPut(foods.map(toFoodRow));
      await db.localPortions.bulkPut(portions.map(toPortionRow));
      await markSeeded(key);
    });
  }
}

/** Keep one food from another country's list, so it can be logged without an account. */
export async function keepCountryFood(id: string): Promise<void> {
  const list = listOf(id);
  if (!list) return;
  const db = getDb();
  if (await db.localFoods.get(id)) return;
  const { foods, portions } = await loadCountryList(list);
  const food = foods.find((row) => row.id === id);
  if (!food) return;
  await db.transaction("rw", db.localFoods, db.localPortions, async () => {
    await db.localFoods.put(toFoodRow(food));
    await db.localPortions.bulkPut(portions.filter((row) => row.foodId === id).map(toPortionRow));
  });
}

async function seedLocalFoods(): Promise<void> {
  const db = getDb();
  if ((await isSeeded(FOOD_SEED_KEY)) && (await db.localFoods.count()) > 0) return;

  // Over a megabyte, so only fetched when this phone does not have it yet.
  const { CATALOG_FOODS, CATALOG_PORTIONS, CATALOG_RECIPE_INGREDIENTS } =
    await import("./catalog-data");

  const foodRows = CATALOG_FOODS.map(toFoodRow);

  const ingredientRows: LocalRecipeIngredientRow[] =
    CATALOG_RECIPE_INGREDIENTS.map((line, index) => ({
      id: `${line.recipeFoodId}:${line.ingredientFoodId}:${index}`,
      recipeFoodId: line.recipeFoodId,
      ingredientFoodId: line.ingredientFoodId,
      grams: line.grams,
      role: line.role,
    }));

  const portionRows = CATALOG_PORTIONS.map(toPortionRow);

  await db.transaction(
    "rw",
    db.localFoods,
    db.localRecipeIngredients,
    db.localPortions,
    db.syncMeta,
    async () => {
      await db.localFoods.bulkPut(foodRows);
      // A dish can lose an ingredient or a portion between versions. Foods,
      // recipes and weights the user made have other ids and stay.
      await db.localRecipeIngredients
        .where("recipeFoodId")
        .anyOf([...new Set(ingredientRows.map((row) => row.recipeFoodId))])
        .delete();
      await db.localRecipeIngredients.bulkPut(ingredientRows);
      const shipped = new Set(CATALOG_FOODS.map((food) => food.id));
      await db.localPortions
        .filter((row) => row.ownerId == null && shipped.has(row.foodId))
        .delete();
      await db.localPortions.bulkPut(portionRows);
      await markSeeded(FOOD_SEED_KEY);
    },
  );
}

let foodSeedLock: Promise<void> | null = null;

/** Store the shipped food library on the device, again whenever it changes. */
export async function ensureLocalFoods(): Promise<void> {
  foodSeedLock ??= seedLocalFoods()
    // Without a connection the main list still works. It tries again next time.
    .then(() => seedCountryFoods().catch((err) => console.info("Country foods not stored yet", err)))
    .finally(() => {
    foodSeedLock = null;
  });
  await foodSeedLock;
}

let exerciseSeedLock: Promise<void> | null = null;

async function seedLocalExercises(): Promise<void> {
  const db = getDb();
  const rows = await db.localExercises.toArray();
  const shared = rows.filter((row) => row.owner_id == null);
  const keptByName = new Map<string, LocalExerciseRow>();
  const duplicateIds: string[] = [];

  for (const row of shared) {
    const key = row.name.trim().toLowerCase();
    if (keptByName.has(key)) {
      duplicateIds.push(row.id);
      continue;
    }
    keptByName.set(key, row);
  }

  if (duplicateIds.length > 0) {
    await db.localExercises.bulkDelete(duplicateIds);
  }

  const missing: LocalExerciseRow[] = EXERCISE_SEEDS.filter(
    (seed) => !keptByName.has(seed.name.trim().toLowerCase()),
  ).map((seed) => ({
    id: crypto.randomUUID(),
    name: seed.name,
    muscle_group: seed.muscle_group,
    equipment: seed.equipment,
    type: seed.type,
    owner_id: null,
  }));

  if (missing.length > 0) {
    await db.localExercises.bulkPut(missing);
  }

  await markSeeded(EXERCISE_SEED_KEY);
}

/** Seed the on-device exercise library once, even if two callers race. */
export async function ensureLocalExercises(): Promise<void> {
  if (!exerciseSeedLock) {
    exerciseSeedLock = seedLocalExercises().finally(() => {
      exerciseSeedLock = null;
    });
  }
  await exerciseSeedLock;
}

export async function saveLocalFood(
  food: FoodSummary & {
    ownerId: string | null;
    cooked_yield_g?: number | null;
    barcode?: string | null;
    source_ref?: string | null;
  },
): Promise<void> {
  await ensureLocalFoods();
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
    barcode: food.barcode ?? null,
    source_ref: food.source_ref ?? null,
  });
}

export async function getLocalFoodByBarcode(
  barcode: string,
): Promise<FoodSummary | null> {
  const code = barcode.replace(/\D/g, "");
  if (!code) return null;
  await ensureLocalFoods();
  const row = await getDb().localFoods.where("barcode").equals(code).first();
  if (row) return foodFromRow(row);
  const byRef = await getDb()
    .localFoods.where("source_ref")
    .equals(`off:${code}`)
    .first();
  return byRef ? foodFromRow(byRef) : null;
}

export async function getLocalFoodBySourceRef(
  sourceRef: string,
): Promise<FoodSummary | null> {
  const ref = sourceRef.trim();
  if (!ref) return null;
  await ensureLocalFoods();
  const row = await getDb().localFoods.where("source_ref").equals(ref).first();
  return row ? foodFromRow(row) : null;
}

export async function listRecentLocalFoods(
  userId: string,
  limit = 20,
): Promise<FoodSummary[]> {
  await ensureLocalFoods();
  const logs = await getDb().foodLogs.where("userId").equals(userId).toArray();
  const live = logs
    .filter((row) => row.deletedAt == null && row.food_id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const lasts = new Map<string, LastLog>();
  for (const log of live) {
    if (!log.food_id || lasts.has(log.food_id)) continue;
    const { grams, portion_label, kcal, protein, carbs, fat } = log;
    lasts.set(log.food_id, { grams, portion_label, kcal, protein, carbs, fat });
    if (lasts.size >= limit) break;
  }

  const rows = await getDb().localFoods.bulkGet([...lasts.keys()]);
  return rows
    .filter((row): row is LocalFoodRow => !!row)
    .map((row) => ({ ...foodFromRow(row), last: lasts.get(row.id) }));
}

/** Foods and recipes made on this phone. */
export async function listOwnLocalFoods(userId: string): Promise<FoodSummary[]> {
  await ensureLocalFoods();
  const rows = await getDb().localFoods.filter((row) => row.ownerId === userId).toArray();
  return rows.map(foodFromRow).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getLocalFood(id: string): Promise<FoodSummary | null> {
  await ensureLocalFoods();
  const row = await getDb().localFoods.get(id);
  return row ? foodFromRow(row) : null;
}

export async function getLocalFoodYield(id: string): Promise<number | null> {
  await ensureLocalFoods();
  const row = await getDb().localFoods.get(id);
  return row?.cooked_yield_g ?? null;
}

export async function searchLocalFoods(
  query: string,
  limit = 25,
): Promise<FoodSummary[]> {
  await ensureLocalFoods();
  const rows = await getDb().localFoods.toArray();
  const q = query.trim();
  if (!q) return [];
  return rankLocalFoods(rows, q, homeRegions(readCountry())).slice(0, limit).map(foodFromRow);
}

export async function listLocalRecipeIngredients(
  recipeFoodId: string,
): Promise<RecipeIngredientLine[]> {
  await ensureLocalFoods();
  const db = getDb();
  const lines = await db.localRecipeIngredients
    .where("recipeFoodId")
    .equals(recipeFoodId)
    .toArray();
  const foods = await db.localFoods.bulkGet(
    lines.map((line) => line.ingredientFoodId),
  );
  const byId = new Map(
    foods.filter((row): row is LocalFoodRow => !!row).map((row) => [row.id, row]),
  );
  const out: RecipeIngredientLine[] = [];
  for (const line of lines) {
    const food = byId.get(line.ingredientFoodId);
    if (!food) continue;
    out.push({
      food: {
        id: food.id,
        name: food.name,
        kcal_per_100g: food.kcal_per_100g,
        protein_per_100g: food.protein_per_100g,
        carbs_per_100g: food.carbs_per_100g,
        fat_per_100g: food.fat_per_100g,
        fibre_per_100g: food.fibre_per_100g,
      },
      grams: line.grams,
      role: line.role,
    });
  }
  return out;
}

export async function saveLocalRecipeIngredients(
  recipeFoodId: string,
  lines: { foodId: string; grams: number; role?: "oil" | "base" | "other" }[],
): Promise<void> {
  const rows: LocalRecipeIngredientRow[] = lines.map((line, index) => ({
    id: `${recipeFoodId}:${line.foodId}:${index}`,
    recipeFoodId,
    ingredientFoodId: line.foodId,
    grams: line.grams,
    role: line.role ?? null,
  }));
  await getDb().localRecipeIngredients.bulkPut(rows);
}

export async function listLocalPortions(foodId: string): Promise<FoodPortion[]> {
  await ensureLocalFoods();
  const rows = await getDb()
    .localPortions.where("foodId")
    .equals(foodId)
    .toArray();
  const byUnit = new Map<string, LocalPortionRow>();
  for (const row of rows) {
    const key = row.unit_name.toLowerCase();
    const existing = byUnit.get(key);
    if (!existing || (row.ownerId && row.calibrated)) {
      byUnit.set(key, row);
    }
  }
  return [...byUnit.values()].map((row) => ({
    id: row.id,
    unit_name: row.unit_name,
    grams: row.grams,
    calibrated: row.calibrated,
  }));
}

export async function saveLocalPortion(row: LocalPortionRow): Promise<void> {
  await getDb().localPortions.put(row);
}

export async function listLocalExercises(
  query = "",
  muscleGroups?: string[],
): Promise<ExerciseSummary[]> {
  await ensureLocalExercises();
  const rows = await getDb().localExercises.toArray();
  const unique = new Map<string, LocalExerciseRow>();
  for (const row of rows) {
    const key = `${row.owner_id ?? "shared"}:${row.name.trim().toLowerCase()}`;
    if (!unique.has(key)) unique.set(key, row);
  }
  const deduped = [...unique.values()];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const muscles = muscleGroups?.map((group) => group.toLowerCase()) ?? [];
  const matched = deduped.filter((row) => {
    const name = row.name.toLowerCase();
    const nameOk = words.every((word) => name.includes(word));
    const muscleOk =
      muscles.length === 0 ||
      (row.muscle_group != null &&
        muscles.includes(row.muscle_group.toLowerCase()));
    return nameOk && muscleOk;
  });
  matched.sort((a, b) => a.name.localeCompare(b.name));
  return matched.slice(0, 500).map(exerciseFromRow);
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
