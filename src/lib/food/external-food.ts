import type { OffMappedFood } from "./off";
import type { FoodSummary } from "./types";
import type { UsdaMappedFood } from "./usda";

export function foodFromOff(food: OffMappedFood, id: string): FoodSummary {
  return {
    id,
    name: food.name,
    brand: food.brand,
    aliases: [],
    region: food.region,
    source: "off",
    confidence: "label",
    kcal_per_100g: food.kcal_per_100g,
    protein_per_100g: food.protein_per_100g,
    carbs_per_100g: food.carbs_per_100g,
    fat_per_100g: food.fat_per_100g,
    fibre_per_100g: food.fibre_per_100g,
    is_recipe: false,
  };
}

export function foodFromUsda(food: UsdaMappedFood, id: string): FoodSummary {
  return {
    id,
    name: food.name,
    brand: food.brand,
    aliases: [],
    region: "US",
    source: "usda",
    confidence: "lab",
    kcal_per_100g: food.kcal_per_100g,
    protein_per_100g: food.protein_per_100g,
    carbs_per_100g: food.carbs_per_100g,
    fat_per_100g: food.fat_per_100g,
    fibre_per_100g: food.fibre_per_100g,
    is_recipe: false,
  };
}

export function foodKey(food: Pick<FoodSummary, "name" | "brand">): string {
  return `${food.name.trim().toLowerCase()}|${(food.brand ?? "").trim().toLowerCase()}`;
}

/** Keep catalog hits first, then append unseen USDA / OFF foods. */
export function mergeSearchFoods<T extends FoodSummary>(
  primary: T[],
  extra: T[],
  limit = 25,
): T[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: T[] = [];

  for (const food of [...primary, ...extra]) {
    const key = foodKey(food);
    if (seenIds.has(food.id) || seenKeys.has(key)) continue;
    seenIds.add(food.id);
    seenKeys.add(key);
    out.push(food);
    if (out.length >= limit) break;
  }
  return out;
}

export function offMissNeedsManual(
  reason: "not_found" | "incomplete" | "error",
): boolean {
  return reason === "not_found" || reason === "incomplete";
}

export function chooseSavedFood(
  serverFood: FoodSummary | null,
  localFood: FoodSummary | null,
  mapped: FoodSummary,
): FoodSummary {
  return serverFood ?? localFood ?? mapped;
}
