/** Scale per-100 g macros to a logged portion. Copied onto food_logs at write time. */

export type Per100g = {
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
};

export type LoggedMacros = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

function n(v: number | string): number {
  return typeof v === "number" ? v : Number(v);
}

export function macrosForGrams(food: Per100g, grams: number): LoggedMacros {
  const f = grams / 100;
  return {
    kcal: round1(n(food.kcal_per_100g) * f),
    protein: round1(n(food.protein_per_100g) * f),
    carbs: round1(n(food.carbs_per_100g) * f),
    fat: round1(n(food.fat_per_100g) * f),
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function sumMacros(rows: LoggedMacros[]): LoggedMacros {
  return rows.reduce(
    (acc, row) => ({
      kcal: round1(acc.kcal + n(row.kcal)),
      protein: round1(acc.protein + n(row.protein)),
      carbs: round1(acc.carbs + n(row.carbs)),
      fat: round1(acc.fat + n(row.fat)),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
