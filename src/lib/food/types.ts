export type Meal = "breakfast" | "lunch" | "dinner" | "snack";

export type FoodConfidence = "lab" | "recipe" | "label" | "estimate";

export type FoodSummary = {
  id: string;
  name: string;
  brand: string | null;
  aliases: string[];
  region: string;
  source: string;
  confidence: FoodConfidence;
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  is_recipe: boolean;
  /** How it was logged the last time. Only on foods from someone's own diary. */
  last?: LastLog;
};

export type LastLog = {
  grams: number;
  portion_label: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type FoodPortion = {
  id: string;
  unit_name: string;
  grams: number;
  calibrated: boolean;
  /** Where the weight came from, when it is not from the food tables. */
  from?: "pack" | "typical";
};

export type FoodLogRow = {
  id: string;
  date: string;
  meal: Meal;
  food_id: string | null;
  grams: number;
  portion_label: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  foods: {
    name: string;
    confidence: FoodConfidence;
  } | null;
};

export const MEALS: { id: Meal; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snack" },
];

export function confidenceBadge(confidence: string): string {
  switch (confidence) {
    case "lab":
      return "LAB";
    case "recipe":
      return "RECIPE";
    case "label":
      return "LABEL";
    default:
      return "EST";
  }
}
