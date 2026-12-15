"use client";

import { randomUUID } from "@/lib/id";
import { createClient } from "@/lib/supabase/client";
import { macrosForGrams } from "./macros";
import { computeRecipePer100, isOilIngredient } from "./recipe";
import { fetchRecipeIngredients } from "./save-recipe";
import { foodLogInputSchema, type FoodLogInput } from "./schemas";
import type { FoodLogRow, FoodSummary, Meal } from "./types";
import { fetchPortionsForUser } from "./portions";

export type SaveLogResult =
  | { ok: true; log: FoodLogRow }
  | { ok: false; error: string };

async function loadFood(
  foodId: string,
): Promise<FoodSummary | { error: string }> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("foods")
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .eq("id", foodId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) return { error: "Food not found" };
  return {
    id: data.id,
    name: data.name,
    brand: data.brand,
    aliases: data.aliases ?? [],
    region: data.region,
    source: data.source,
    confidence: data.confidence as FoodSummary["confidence"],
    kcal_per_100g: Number(data.kcal_per_100g),
    protein_per_100g: Number(data.protein_per_100g),
    carbs_per_100g: Number(data.carbs_per_100g),
    fat_per_100g: Number(data.fat_per_100g),
    fibre_per_100g: Number(data.fibre_per_100g),
    is_recipe: data.is_recipe,
  };
}

/** Insert or update a food log. Macros are always recomputed and copied at write time. */
export async function saveFoodLog(raw: FoodLogInput): Promise<SaveLogResult> {
  const parsed = foodLogInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid log",
    };
  }

  const input = parsed.data;
  const food = await loadFood(input.foodId);
  if ("error" in food) return { ok: false, error: food.error };

  let per100 = food;
  let portionLabel = input.portionLabel ?? null;

  if (food.is_recipe && input.oilLevel && input.oilLevel !== "normal") {
    try {
      const ingredients = await fetchRecipeIngredients(food.id);
      if (ingredients.some(isOilIngredient) && food) {
        const yieldG =
          // cooked_yield stored on food — reload if needed
          (await loadCookedYield(food.id)) ?? 100;
        const adjusted = computeRecipePer100(
          ingredients,
          yieldG,
          input.oilLevel,
        );
        per100 = { ...food, ...adjusted };
        portionLabel = [portionLabel, `oil:${input.oilLevel}`]
          .filter(Boolean)
          .join(" · ");
      }
    } catch {
      // Fall back to stored recipe macros
    }
  }

  const macros = macrosForGrams(per100, input.grams);
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const id = input.id ?? randomUUID();
  const payload = {
    id,
    user_id: user.id,
    date: input.date,
    meal: input.meal,
    food_id: input.foodId,
    grams: input.grams,
    portion_label: portionLabel,
    kcal: macros.kcal,
    protein: macros.protein,
    carbs: macros.carbs,
    fat: macros.fat,
    updated_at: new Date().toISOString(),
    deleted_at: null,
  };

  if (input.id) {
    const { error } = await supabase
      .from("food_logs")
      .update({
        date: payload.date,
        meal: payload.meal,
        food_id: payload.food_id,
        grams: payload.grams,
        portion_label: payload.portion_label,
        kcal: payload.kcal,
        protein: payload.protein,
        carbs: payload.carbs,
        fat: payload.fat,
        updated_at: payload.updated_at,
        deleted_at: null,
      })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("food_logs").insert(payload);
    if (error) return { ok: false, error: error.message };
  }

  return {
    ok: true,
    log: {
      id,
      date: payload.date,
      meal: payload.meal as Meal,
      food_id: payload.food_id,
      grams: payload.grams,
      portion_label: payload.portion_label,
      kcal: payload.kcal,
      protein: payload.protein,
      carbs: payload.carbs,
      fat: payload.fat,
      foods: { name: food.name, confidence: food.confidence },
    },
  };
}

export async function deleteFoodLog(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const { error } = await supabase
    .from("food_logs")
    .update({
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchDayLogs(
  date: string,
): Promise<{ ok: true; logs: FoodLogRow[] } | { ok: false; error: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const { data, error } = await supabase
    .from("food_logs")
    .select(
      "id, date, meal, food_id, grams, portion_label, kcal, protein, carbs, fat, foods(name, confidence)",
    )
    .eq("user_id", user.id)
    .eq("date", date)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error) return { ok: false, error: error.message };

  const logs: FoodLogRow[] = (data ?? []).map((row) => {
    const foodsJoin = row.foods as
      | { name: string; confidence: string }
      | { name: string; confidence: string }[]
      | null;
    const foods = Array.isArray(foodsJoin) ? foodsJoin[0] ?? null : foodsJoin;

    return {
      id: row.id,
      date: row.date,
      meal: row.meal as Meal,
      food_id: row.food_id,
      grams: Number(row.grams),
      portion_label: row.portion_label,
      kcal: Number(row.kcal),
      protein: Number(row.protein),
      carbs: Number(row.carbs),
      fat: Number(row.fat),
      foods: foods
        ? {
            name: foods.name,
            confidence: foods.confidence as FoodSummary["confidence"],
          }
        : null,
    };
  });

  return { ok: true, logs };
}

export async function fetchPortions(foodId: string) {
  return fetchPortionsForUser(foodId);
}

async function loadCookedYield(foodId: string): Promise<number | null> {
  const supabase = createClient();
  const { data } = await supabase
    .from("foods")
    .select("cooked_yield_g")
    .eq("id", foodId)
    .maybeSingle();
  return data?.cooked_yield_g != null ? Number(data.cooked_yield_g) : null;
}
