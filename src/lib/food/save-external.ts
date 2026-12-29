"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import {
  getLocalFoodByBarcode,
  getLocalFoodBySourceRef,
  saveLocalFood,
} from "@/lib/local/catalog";

import {
  chooseSavedFood,
  foodFromOff,
  foodFromUsda,
} from "./external-food";
import type { OffMappedFood } from "./off";
import type { FoodSummary } from "./types";
import type { UsdaMappedFood } from "./usda";

async function readFoodResponse(res: Response): Promise<FoodSummary | null> {
  try {
    const json: unknown = await res.json();
    if (
      !res.ok ||
      typeof json !== "object" ||
      !json ||
      !("food" in json) ||
      typeof (json as { food: unknown }).food !== "object" ||
      !(json as { food: FoodSummary }).food
    ) {
      if (!res.ok) {
        console.info("Food cache request failed", res.status, json);
      }
      return null;
    }
    return (json as { food: FoodSummary }).food;
  } catch (err) {
    console.info("Food cache response could not be read", err);
    return null;
  }
}

async function cacheOffOnServer(food: OffMappedFood): Promise<FoodSummary | null> {
  if (!canUseRemoteBackend()) return null;
  try {
    const res = await fetch("/api/foods/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        barcode: food.barcode,
        name: food.name,
        brand: food.brand,
        region: food.region,
        source: "off",
        source_ref: food.source_ref,
        confidence: "label",
        kcal_per_100g: food.kcal_per_100g,
        protein_per_100g: food.protein_per_100g,
        carbs_per_100g: food.carbs_per_100g,
        fat_per_100g: food.fat_per_100g,
        fibre_per_100g: food.fibre_per_100g,
      }),
    });
    return readFoodResponse(res);
  } catch (err) {
    console.info("OFF server cache skipped", err);
    return null;
  }
}

async function cacheUsdaOnServer(
  food: UsdaMappedFood,
): Promise<FoodSummary | null> {
  if (!canUseRemoteBackend()) return null;
  try {
    const res = await fetch("/api/foods/usda", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fdcId: food.fdcId }),
    });
    return readFoodResponse(res);
  } catch (err) {
    console.info("USDA server cache skipped", err);
    return null;
  }
}

async function persistLocal(
  food: FoodSummary,
  extra: { barcode?: string | null; source_ref?: string | null },
): Promise<void> {
  await saveLocalFood({
    ...food,
    ownerId: null,
    barcode: extra.barcode ?? null,
    source_ref: extra.source_ref ?? null,
  });
}

/** Use a complete OFF product: cache on the server when possible, always keep a local copy. */
export async function saveOffFood(food: OffMappedFood): Promise<FoodSummary> {
  const local = await getLocalFoodByBarcode(food.barcode);
  const serverFood = await cacheOffOnServer(food);
  const mapped = foodFromOff(food, local?.id ?? randomUUID());
  const chosen = chooseSavedFood(serverFood, local, mapped);
  await persistLocal(chosen, {
    barcode: food.barcode,
    source_ref: food.source_ref,
  });
  return chosen;
}

/** Save a USDA hit locally, and cache on the server when signed in. */
export async function saveUsdaFood(food: UsdaMappedFood): Promise<FoodSummary> {
  const local = await getLocalFoodBySourceRef(food.source_ref);
  const serverFood = await cacheUsdaOnServer(food);
  const mapped = foodFromUsda(food, local?.id ?? randomUUID());
  const chosen = chooseSavedFood(serverFood, local, mapped);
  await persistLocal(chosen, { source_ref: food.source_ref });
  return chosen;
}

export async function saveLabelFood(input: {
  barcode: string;
  name: string;
  brand: string | null;
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
}): Promise<FoodSummary> {
  const local = await getLocalFoodByBarcode(input.barcode);
  let serverFood: FoodSummary | null = null;
  if (canUseRemoteBackend()) {
    try {
      const res = await fetch("/api/foods/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcode: input.barcode,
          name: input.name,
          brand: input.brand,
          region: "OTHER",
          source: "label",
          source_ref: `label:${input.barcode}`,
          confidence: "label",
          kcal_per_100g: input.kcal_per_100g,
          protein_per_100g: input.protein_per_100g,
          carbs_per_100g: input.carbs_per_100g,
          fat_per_100g: input.fat_per_100g,
          fibre_per_100g: input.fibre_per_100g,
        }),
      });
      serverFood = await readFoodResponse(res);
    } catch (err) {
      console.info("Label server cache skipped", err);
    }
  }

  const mapped: FoodSummary = {
    id: local?.id ?? randomUUID(),
    name: input.name,
    brand: input.brand,
    aliases: [],
    region: "OTHER",
    source: "user",
    confidence: "label",
    kcal_per_100g: input.kcal_per_100g,
    protein_per_100g: input.protein_per_100g,
    carbs_per_100g: input.carbs_per_100g,
    fat_per_100g: input.fat_per_100g,
    fibre_per_100g: input.fibre_per_100g,
    is_recipe: false,
  };
  const chosen = chooseSavedFood(serverFood, local, mapped);
  await persistLocal(chosen, {
    barcode: input.barcode,
    source_ref: `label:${input.barcode}`,
  });
  return chosen;
}
