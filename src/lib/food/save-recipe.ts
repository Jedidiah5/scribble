"use client";

import { randomUUID } from "@/lib/id";
import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import {
  getLocalFood,
  listLocalRecipeIngredients,
  saveLocalFood,
  saveLocalRecipeIngredients,
} from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { z } from "zod";

import {
  computeRecipePer100,
  recipeMacrosSane,
  type RecipeIngredientLine,
} from "./recipe";
import type { FoodSummary } from "./types";

const recipeInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  cookedYieldG: z.number().positive().max(20000),
  ingredients: z
    .array(
      z.object({
        foodId: z.string().uuid(),
        grams: z.number().positive().max(20000),
        role: z.enum(["oil", "base", "other"]).optional(),
      }),
    )
    .min(1)
    .max(40),
});

export type SaveRecipeResult =
  | { ok: true; food: FoodSummary }
  | { ok: false; error: string };

export async function saveUserRecipe(raw: unknown): Promise<SaveRecipeResult> {
  const parsed = recipeInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid recipe",
    };
  }

  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const input = parsed.data;
  const ids = input.ingredients.map((i) => i.foodId);

  if (!canUseRemoteBackend()) {
    const lines: RecipeIngredientLine[] = [];
    for (const ing of input.ingredients) {
      const food = await getLocalFood(ing.foodId);
      if (!food) return { ok: false, error: `Missing ingredient ${ing.foodId}` };
      lines.push({
        food,
        grams: ing.grams,
        role: ing.role ?? null,
      });
    }
    const macros = computeRecipePer100(lines, input.cookedYieldG, "normal");
    if (!recipeMacrosSane(macros)) {
      return {
        ok: false,
        error: "Macros fail the 15% Atwater sanity check — check grams and yield",
      };
    }
    const id = randomUUID();
    const food: FoodSummary = {
      id,
      name: input.name,
      brand: null,
      aliases: [],
      region: "NG",
      source: "recipe",
      confidence: "recipe",
      kcal_per_100g: macros.kcal_per_100g,
      protein_per_100g: macros.protein_per_100g,
      carbs_per_100g: macros.carbs_per_100g,
      fat_per_100g: macros.fat_per_100g,
      fibre_per_100g: macros.fibre_per_100g,
      is_recipe: true,
    };
    await saveLocalFood({
      ...food,
      ownerId: user.id,
      cooked_yield_g: input.cookedYieldG,
    });
    await saveLocalRecipeIngredients(id, input.ingredients);
    return { ok: true, food };
  }

  const supabase = tryCreateClient();
  if (!supabase) return { ok: false, error: "Not signed in" };

  const { data: foods, error: loadError } = await supabase
    .from("foods")
    .select(
      "id, name, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g",
    )
    .in("id", ids)
    .is("deleted_at", null);

  if (loadError) return { ok: false, error: loadError.message };
  const byId = new Map((foods ?? []).map((f) => [f.id, f]));

  const lines: RecipeIngredientLine[] = [];
  for (const ing of input.ingredients) {
    const food = byId.get(ing.foodId);
    if (!food) return { ok: false, error: `Missing ingredient ${ing.foodId}` };
    lines.push({
      food: {
        id: food.id,
        name: food.name,
        kcal_per_100g: Number(food.kcal_per_100g),
        protein_per_100g: Number(food.protein_per_100g),
        carbs_per_100g: Number(food.carbs_per_100g),
        fat_per_100g: Number(food.fat_per_100g),
        fibre_per_100g: Number(food.fibre_per_100g),
      },
      grams: ing.grams,
      role: ing.role ?? null,
    });
  }

  const macros = computeRecipePer100(lines, input.cookedYieldG, "normal");
  if (!recipeMacrosSane(macros)) {
    return {
      ok: false,
      error: "Macros fail the 15% Atwater sanity check — check grams and yield",
    };
  }

  const id = randomUUID();
  const { error: foodError } = await supabase.from("foods").insert({
    id,
    name: input.name,
    brand: null,
    barcode: null,
    aliases: [],
    region: "NG",
    source: "recipe",
    source_ref: `user-recipe:${id}`,
    kcal_per_100g: macros.kcal_per_100g,
    protein_per_100g: macros.protein_per_100g,
    carbs_per_100g: macros.carbs_per_100g,
    fat_per_100g: macros.fat_per_100g,
    fibre_per_100g: macros.fibre_per_100g,
    confidence: "recipe",
    owner_id: user.id,
    is_recipe: true,
    cooked_yield_g: input.cookedYieldG,
  });
  if (foodError) return { ok: false, error: foodError.message };

  const ingredientRows = input.ingredients.map((ing) => ({
    id: randomUUID(),
    recipe_food_id: id,
    ingredient_food_id: ing.foodId,
    grams: ing.grams,
    role: ing.role ?? null,
  }));

  const { error: ingError } = await supabase
    .from("recipe_ingredients")
    .insert(ingredientRows);
  if (ingError) return { ok: false, error: ingError.message };

  return {
    ok: true,
    food: {
      id,
      name: input.name,
      brand: null,
      aliases: [],
      region: "NG",
      source: "recipe",
      confidence: "recipe",
      kcal_per_100g: macros.kcal_per_100g,
      protein_per_100g: macros.protein_per_100g,
      carbs_per_100g: macros.carbs_per_100g,
      fat_per_100g: macros.fat_per_100g,
      fibre_per_100g: macros.fibre_per_100g,
      is_recipe: true,
    },
  };
}

export async function fetchRecipeIngredients(
  recipeFoodId: string,
): Promise<RecipeIngredientLine[]> {
  if (!canUseRemoteBackend()) {
    return listLocalRecipeIngredients(recipeFoodId);
  }
  const supabase = tryCreateClient();
  if (!supabase) return listLocalRecipeIngredients(recipeFoodId);
  const { data, error } = await supabase
    .from("recipe_ingredients")
    .select(
      "grams, role, foods:ingredient_food_id(id, name, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g)",
    )
    .eq("recipe_food_id", recipeFoodId)
    .is("deleted_at", null);

  if (error) throw new Error(error.message);

  const lines: RecipeIngredientLine[] = [];
  for (const row of data ?? []) {
    const foodJoin = row.foods as
      | {
          id: string;
          name: string;
          kcal_per_100g: number;
          protein_per_100g: number;
          carbs_per_100g: number;
          fat_per_100g: number;
          fibre_per_100g: number;
        }
      | null;
    if (!foodJoin) continue;
    lines.push({
      food: {
        id: foodJoin.id,
        name: foodJoin.name,
        kcal_per_100g: Number(foodJoin.kcal_per_100g),
        protein_per_100g: Number(foodJoin.protein_per_100g),
        carbs_per_100g: Number(foodJoin.carbs_per_100g),
        fat_per_100g: Number(foodJoin.fat_per_100g),
        fibre_per_100g: Number(foodJoin.fibre_per_100g),
      },
      grams: Number(row.grams),
      role: (row.role as RecipeIngredientLine["role"]) ?? null,
    });
  }
  return lines;
}
