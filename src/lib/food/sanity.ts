import type { Per100g } from "./macros";

function n(v: number | string): number {
  return typeof v === "number" ? v : Number(v);
}

/** CONTEXT: kcal within 15% of 4×protein + 4×carbs + 9×fat for shared foods. */
export function macrosWithinAtwater(macros: Per100g, tolerance = 0.15): boolean {
  const expected =
    4 * n(macros.protein_per_100g) +
    4 * n(macros.carbs_per_100g) +
    9 * n(macros.fat_per_100g);
  if (expected <= 0) return n(macros.kcal_per_100g) === 0;
  return Math.abs(n(macros.kcal_per_100g) - expected) / expected <= tolerance;
}
