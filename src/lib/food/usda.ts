import { z } from "zod";

import { macrosWithinAtwater } from "./sanity";

/**
 * USDA FoodData Central — server only (USDA_API_KEY).
 * Prefer Foundation + SR Legacy for generic gaps (not branded type-ahead).
 */

const nutrientSchema = z
  .object({
    nutrientId: z.number().optional(),
    nutrientNumber: z.union([z.string(), z.number()]).optional(),
    nutrientName: z.string().optional(),
    value: z.number().optional(),
    amount: z.number().optional(),
    unitName: z.string().optional(),
    /** Detail endpoint nests id/number under `nutrient`. */
    nutrient: z
      .object({
        id: z.number().optional(),
        number: z.union([z.string(), z.number()]).optional(),
        name: z.string().optional(),
        unitName: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

const usdaFoodSchema = z
  .object({
    fdcId: z.number(),
    description: z.string(),
    brandOwner: z.string().optional().nullable(),
    dataType: z.string().optional(),
    foodNutrients: z.array(nutrientSchema).optional(),
  })
  .passthrough();

const usdaSearchSchema = z.object({
  foods: z.array(usdaFoodSchema).default([]),
  totalHits: z.number().optional(),
});

export type UsdaMappedFood = {
  fdcId: number;
  name: string;
  brand: string | null;
  dataType: string | null;
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  source_ref: string;
};

const NUTRIENT = {
  protein: new Set(["1003", "203"]),
  fat: new Set(["1004", "204"]),
  carbs: new Set(["1005", "205"]),
  kcal: new Set(["1008", "208"]),
  fibre: new Set(["1079", "291"]),
} as const;

function nutrientKeys(n: z.infer<typeof nutrientSchema>): string[] {
  const keys: string[] = [];
  if (n.nutrientId != null) keys.push(String(n.nutrientId));
  if (n.nutrientNumber != null) keys.push(String(n.nutrientNumber));
  if (n.nutrient?.id != null) keys.push(String(n.nutrient.id));
  if (n.nutrient?.number != null) keys.push(String(n.nutrient.number));
  return keys;
}

function nutrientAmount(n: z.infer<typeof nutrientSchema>): number | null {
  const v = n.value ?? n.amount;
  return v != null && Number.isFinite(v) ? v : null;
}

function nutrientUnit(n: z.infer<typeof nutrientSchema>): string {
  return (n.unitName ?? n.nutrient?.unitName ?? "").toUpperCase();
}

export function mapUsdaFood(
  food: z.infer<typeof usdaFoodSchema>,
): UsdaMappedFood | null {
  const nutrients = food.foodNutrients ?? [];
  let protein: number | null = null;
  let fat: number | null = null;
  let carbs: number | null = null;
  let kcal: number | null = null;
  let fibre = 0;

  for (const n of nutrients) {
    const keys = nutrientKeys(n);
    const amount = nutrientAmount(n);
    if (keys.length === 0 || amount == null) continue;
    if (keys.some((k) => NUTRIENT.protein.has(k))) protein = amount;
    else if (keys.some((k) => NUTRIENT.fat.has(k))) fat = amount;
    else if (keys.some((k) => NUTRIENT.carbs.has(k))) carbs = amount;
    else if (keys.some((k) => NUTRIENT.kcal.has(k))) {
      // Prefer kcal; skip kJ rows
      const unit = nutrientUnit(n);
      if (unit === "KJ" || unit === "KJOULES") continue;
      kcal = amount;
    } else if (keys.some((k) => NUTRIENT.fibre.has(k))) fibre = amount;
  }

  if (
    protein == null ||
    fat == null ||
    carbs == null ||
    kcal == null ||
    !food.description.trim()
  ) {
    return null;
  }

  const mapped: UsdaMappedFood = {
    fdcId: food.fdcId,
    name: food.description.trim().slice(0, 200),
    brand: food.brandOwner?.trim() || null,
    dataType: food.dataType ?? null,
    kcal_per_100g: kcal,
    protein_per_100g: protein,
    carbs_per_100g: carbs,
    fat_per_100g: fat,
    fibre_per_100g: fibre,
    source_ref: `usda:${food.fdcId}`,
  };

  if (
    !macrosWithinAtwater({
      kcal_per_100g: mapped.kcal_per_100g,
      protein_per_100g: mapped.protein_per_100g,
      carbs_per_100g: mapped.carbs_per_100g,
      fat_per_100g: mapped.fat_per_100g,
    })
  ) {
    return null;
  }

  return mapped;
}

export async function searchUsdaFoods(
  query: string,
  apiKey: string,
  pageSize = 12,
): Promise<UsdaMappedFood[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("query", q);
  url.searchParams.set("pageSize", String(pageSize));
  url.searchParams.append("dataType", "Foundation");
  url.searchParams.append("dataType", "SR Legacy");
  url.searchParams.append("dataType", "Survey (FNDDS)");

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`USDA HTTP ${res.status}`);
  }

  const json: unknown = await res.json();
  const parsed = usdaSearchSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("Unexpected USDA response");
  }

  const out: UsdaMappedFood[] = [];
  const seen = new Set<number>();
  for (const food of parsed.data.foods) {
    if (seen.has(food.fdcId)) continue;
    const mapped = mapUsdaFood(food);
    if (!mapped) continue;
    seen.add(food.fdcId);
    out.push(mapped);
    if (out.length >= pageSize) break;
  }
  return out;
}

/** Fetch one FDC food and map macros (for cache-on-select). */
export async function fetchUsdaByFdcId(
  fdcId: number,
  apiKey: string,
): Promise<UsdaMappedFood | null> {
  const url = new URL(`https://api.nal.usda.gov/fdc/v1/food/${fdcId}`);
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`USDA HTTP ${res.status}`);
  }

  const json: unknown = await res.json();
  const parsed = usdaFoodSchema.safeParse(json);
  if (!parsed.success) return null;
  return mapUsdaFood(parsed.data);
}
