import type { Per100g } from "./macros";
import type { FoodSummary } from "./types";

export type OilLevel = "light" | "normal" | "heavy";

export const OIL_MULTIPLIER: Record<OilLevel, number> = {
  light: 0.5,
  normal: 1,
  heavy: 1.5,
};

export type RecipeIngredientLine = {
  food: Pick<
    FoodSummary,
    | "id"
    | "name"
    | "kcal_per_100g"
    | "protein_per_100g"
    | "carbs_per_100g"
    | "fat_per_100g"
    | "fibre_per_100g"
  >;
  grams: number;
  role?: "oil" | "base" | "other" | null;
};

function n(v: number | string): number {
  return typeof v === "number" ? v : Number(v);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isOilIngredient(line: RecipeIngredientLine): boolean {
  if (line.role === "oil") return true;
  return (
    n(line.food.fat_per_100g) >= 99 && n(line.food.kcal_per_100g) >= 880
  );
}

/** Compute per-100 g macros from batch ingredients and cooked yield. */
export function computeRecipePer100(
  ingredients: RecipeIngredientLine[],
  cookedYieldG: number,
  oilLevel: OilLevel = "normal",
): Per100g & { fibre_per_100g: number } {
  if (cookedYieldG <= 0) {
    throw new Error("Cooked yield must be positive");
  }

  const mult = OIL_MULTIPLIER[oilLevel];
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fibre = 0;

  for (const line of ingredients) {
    const grams = isOilIngredient(line) ? line.grams * mult : line.grams;
    const f = grams / 100;
    kcal += n(line.food.kcal_per_100g) * f;
    protein += n(line.food.protein_per_100g) * f;
    carbs += n(line.food.carbs_per_100g) * f;
    fat += n(line.food.fat_per_100g) * f;
    fibre += n(line.food.fibre_per_100g) * f;
  }

  const scale = 100 / cookedYieldG;
  return {
    kcal_per_100g: round1(kcal * scale),
    protein_per_100g: round1(protein * scale),
    carbs_per_100g: round1(carbs * scale),
    fat_per_100g: round1(fat * scale),
    fibre_per_100g: round1(fibre * scale),
  };
}

/** Atwater sanity: kcal within 15% of 4P+4C+9F. */
export function recipeMacrosSane(macros: Per100g): boolean {
  const expected =
    4 * n(macros.protein_per_100g) +
    4 * n(macros.carbs_per_100g) +
    9 * n(macros.fat_per_100g);
  if (expected <= 0) return n(macros.kcal_per_100g) === 0;
  return Math.abs(n(macros.kcal_per_100g) - expected) / expected <= 0.15;
}
