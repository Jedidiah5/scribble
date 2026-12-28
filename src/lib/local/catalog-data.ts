import foodsJson from "./data/foods.json";
import ingredientsJson from "./data/recipe-ingredients.json";
import portionsJson from "./data/portions.json";

export type CatalogFood = {
  id: string;
  name: string;
  brand: string | null;
  aliases: string[];
  region: string;
  source: string;
  source_ref: string;
  confidence: "lab" | "recipe" | "label" | "estimate";
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  is_recipe: boolean;
  cooked_yield_g: number | null;
};

export type CatalogIngredient = {
  recipeFoodId: string;
  ingredientFoodId: string;
  grams: number;
  role: "oil" | "base" | "other" | null;
};

export type CatalogPortion = {
  id: string;
  foodId: string;
  unit_name: string;
  grams: number;
  calibrated: boolean;
};

export const CATALOG_FOODS = foodsJson as CatalogFood[];
export const CATALOG_RECIPE_INGREDIENTS = ingredientsJson as CatalogIngredient[];
export const CATALOG_PORTIONS = portionsJson as CatalogPortion[];

export const STARTER_FOOD_REFS = [
  "recipe:jollof",
  "recipe:eba",
  "recipe:egusi",
  "recipe:moi-moi",
  "02_035",
  "02_084",
  "01_038",
  "13-532",
] as const;
