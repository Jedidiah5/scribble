"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb, type CachedFoodLog } from "@/lib/db/dexie";
import { overlayPending } from "@/lib/db/outbox-rules";
import { cacheFoodLog, enqueueAndFlush, pendingIds } from "@/lib/db/sync";
import { getLocalFood, getLocalFoodYield } from "@/lib/local/catalog";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import { macrosForGrams } from "./macros";
import { computeRecipePer100, isOilIngredient } from "./recipe";
import { fetchRecipeIngredients } from "./save-recipe";
import { foodLogInputSchema, type FoodLogInput } from "./schemas";
import { foodName } from "./product-name";
import type { FoodLogRow, FoodSummary, Meal } from "./types";
import { ensureServerFood } from "./server-catalog";

export type SaveLogResult =
  | { ok: true; log: FoodLogRow }
  | { ok: false; error: string };

/** The food to log. Its id can differ from the one asked for, see `ensureServerFood`. */
async function loadFood(
  foodId: string,
  added = false,
): Promise<FoodSummary | { error: string }> {
  if (!canUseRemoteBackend()) {
    const local = await getLocalFood(foodId);
    return local ?? { error: "Food not found" };
  }

  try {
    const supabase = tryCreateClient();
    if (!supabase) {
      const local = await getLocalFood(foodId);
      return local ?? { error: "Food not found" };
    }
    const { data, error } = await supabase
      .from("foods")
      .select(
        "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
      )
      .eq("id", foodId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) {
      const local = await getLocalFood(foodId);
      return local ?? { error: error.message };
    }
    if (!data && !added) {
      // The diary can only point at foods the server has.
      try {
        return await loadFood(await ensureServerFood(supabase, foodId), true);
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Food not found" };
      }
    }
    if (!data) {
      const local = await getLocalFood(foodId);
      return local ?? { error: "Food not found" };
    }
    return {
      id: data.id,
      name: foodName(data),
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
  } catch {
    const local = await getLocalFood(foodId);
    return local ?? { error: "Food not found" };
  }
}

/** Insert or update a food log. Macros are always recomputed and copied at write time. */
export async function saveFoodLog(
  raw: FoodLogInput,
  /** Skips looking the food up again when the screen already has it. */
  known?: FoodSummary,
): Promise<SaveLogResult> {
  const parsed = foodLogInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid log",
    };
  }

  const input = parsed.data;
  const food = known?.id === input.foodId ? known : await loadFood(input.foodId);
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
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const id = input.id ?? randomUUID();
  const updatedAt = new Date().toISOString();
  const payload = {
    id,
    user_id: user.id,
    date: input.date,
    meal: input.meal,
    food_id: food.id,
    grams: input.grams,
    portion_label: portionLabel,
    kcal: macros.kcal,
    protein: macros.protein,
    carbs: macros.carbs,
    fat: macros.fat,
    updated_at: updatedAt,
    deleted_at: null,
  };

  await cacheFoodLog({
    id,
    userId: user.id,
    date: payload.date,
    meal: payload.meal,
    food_id: payload.food_id,
    grams: payload.grams,
    portion_label: payload.portion_label,
    kcal: payload.kcal,
    protein: payload.protein,
    carbs: payload.carbs,
    fat: payload.fat,
    food_name: food.name,
    food_confidence: food.confidence,
    updatedAt,
    deletedAt: null,
  });

  await enqueueAndFlush({
    userId: user.id,
    table: "food_logs",
    entityId: id,
    op: "upsert",
    payload,
    updatedAt,
  });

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
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const updatedAt = new Date().toISOString();
  const deletedAt = updatedAt;
  const db = getDb();
  const cached = await db.foodLogs.get(id);
  if (cached) {
    await cacheFoodLog({ ...cached, updatedAt, deletedAt });
  }

  await enqueueAndFlush({
    userId: user.id,
    table: "food_logs",
    entityId: id,
    op: "delete",
    payload: { deleted_at: deletedAt, updated_at: updatedAt },
    updatedAt,
  });

  return { ok: true };
}

/** Put saves and deletes made on this phone on top of what is on screen. */
export async function withSavedChanges(
  logs: FoodLogRow[],
  date: string,
): Promise<FoodLogRow[]> {
  const user = await getAppUser();
  return user ? overlayPending(logs, await pendingDayLogs(user.id, date)) : logs;
}

/**
 * Log the same entries again on another day. The calories come from the entries
 * themselves, so nothing has to be looked up. Gives back the new ids.
 */
export async function repeatFoodLogs(rows: Omit<FoodLogRow, "id" | "date">[], date: string): Promise<string[]> {
  const user = await getAppUser();
  if (!user) throw new Error("Not signed in");

  const added: string[] = [];
  for (const row of rows) {
    const id = randomUUID();
    added.push(id);
    const updatedAt = new Date().toISOString();
    const { meal, food_id, grams, portion_label, kcal, protein, carbs, fat } = row;
    const entry = { id, date, meal, food_id, grams, portion_label, kcal, protein, carbs, fat };
    await cacheFoodLog({
      ...entry,
      userId: user.id,
      food_name: row.foods?.name ?? null,
      food_confidence: row.foods?.confidence ?? null,
      updatedAt,
      deletedAt: null,
    });
    await enqueueAndFlush({
      userId: user.id,
      table: "food_logs",
      entityId: id,
      op: "upsert",
      payload: { ...entry, user_id: user.id, updated_at: updatedAt, deleted_at: null },
      updatedAt,
    });
  }
  return added;
}

/** What this phone already has for the day, to show while the server answers. */
export async function fetchSavedDayLogs(date: string): Promise<FoodLogRow[]> {
  const user = await getAppUser();
  return user ? fetchDayLogsFromCache(user.id, date) : [];
}

function fromCache(row: CachedFoodLog): FoodLogRow {
  return {
    id: row.id,
    date: row.date,
    meal: row.meal as Meal,
    food_id: row.food_id,
    grams: row.grams,
    portion_label: row.portion_label,
    kcal: row.kcal,
    protein: row.protein,
    carbs: row.carbs,
    fat: row.fat,
    foods:
      row.food_name && row.food_confidence
        ? {
            name: row.food_name,
            confidence: row.food_confidence as FoodSummary["confidence"],
          }
        : null,
  };
}

async function fetchDayLogsFromCache(
  userId: string,
  date: string,
): Promise<FoodLogRow[]> {
  const rows = await getDb()
    .foodLogs.where({ userId, date })
    .filter((r) => r.deletedAt == null)
    .toArray();
  rows.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  return rows.map(fromCache);
}

/** Entries saved or deleted here that the server does not have yet. */
async function pendingDayLogs(userId: string, date: string) {
  const ids = await pendingIds(userId, "food_logs");
  const rows = await getDb().foodLogs.bulkGet(ids);
  return rows.flatMap((row) =>
    row
      ? [{ id: row.id, row: row.deletedAt == null && row.date === date ? fromCache(row) : null }]
      : [],
  );
}

export async function fetchDayLogs(
  date: string,
): Promise<{ ok: true; logs: FoodLogRow[] } | { ok: false; error: string }> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  if (
    user.mode === "local" ||
    !canUseRemoteBackend() ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  ) {
    return { ok: true, logs: await fetchDayLogsFromCache(user.id, date) };
  }

  const supabase = tryCreateClient();
  if (!supabase) {
    return { ok: true, logs: await fetchDayLogsFromCache(user.id, date) };
  }

  const { data, error } = await supabase
    .from("food_logs")
    .select(
      "id, date, meal, food_id, grams, portion_label, kcal, protein, carbs, fat, updated_at, foods(name, confidence, source)",
    )
    .eq("user_id", user.id)
    .eq("date", date)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error) {
    return { ok: true, logs: await fetchDayLogsFromCache(user.id, date) };
  }

  const logs: FoodLogRow[] = (data ?? []).map((row) => {
    const foodsJoin = row.foods as
      | { name: string; confidence: string; source: string }
      | { name: string; confidence: string; source: string }[]
      | null;
    const joined = Array.isArray(foodsJoin) ? foodsJoin[0] ?? null : foodsJoin;
    const foods = joined && { name: foodName(joined), confidence: joined.confidence };

    void cacheFoodLog({
      id: row.id,
      userId: user.id,
      date: row.date,
      meal: row.meal,
      food_id: row.food_id,
      grams: Number(row.grams),
      portion_label: row.portion_label,
      kcal: Number(row.kcal),
      protein: Number(row.protein),
      carbs: Number(row.carbs),
      fat: Number(row.fat),
      food_name: foods?.name ?? null,
      food_confidence: foods?.confidence ?? null,
      updatedAt: String(row.updated_at ?? new Date().toISOString()),
      deletedAt: null,
    });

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

  return {
    ok: true,
    logs: overlayPending(logs, await pendingDayLogs(user.id, date)),
  };
}

async function loadCookedYield(foodId: string): Promise<number | null> {
  if (!canUseRemoteBackend()) {
    return getLocalFoodYield(foodId);
  }
  const supabase = tryCreateClient();
  if (!supabase) return getLocalFoodYield(foodId);
  const { data } = await supabase
    .from("foods")
    .select("cooked_yield_g")
    .eq("id", foodId)
    .maybeSingle();
  return data?.cooked_yield_g != null ? Number(data.cooked_yield_g) : null;
}
