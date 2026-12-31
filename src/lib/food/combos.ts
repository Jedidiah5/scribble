"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import { z } from "zod";

import { saveFoodLog } from "./save-log";
import type { Meal } from "./types";

const comboItemSchema = z.object({
  foodId: z.string().uuid(),
  grams: z.number().positive().max(5000),
  portionLabel: z.string().max(80).nullable().optional(),
});

const saveComboSchema = z.object({
  name: z.string().trim().min(1).max(80),
  items: z.array(comboItemSchema).min(1).max(20),
});

export type ComboSummary = {
  id: string;
  name: string;
  items: {
    food_id: string;
    grams: number;
    portion_label: string | null;
    foods: { name: string } | null;
  }[];
};

export async function saveCombo(raw: unknown): Promise<
  { ok: true; id: string } | { ok: false; error: string }
> {
  const parsed = saveComboSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid combo",
    };
  }

  if (!canUseRemoteBackend()) {
    return { ok: false, error: "Combos sync when the server is connected." };
  }
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return { ok: false, error: "Not signed in" };

  const id = randomUUID();
  const { error } = await supabase.from("food_combos").insert({
    id,
    user_id: user.id,
    name: parsed.data.name,
  });
  if (error) return { ok: false, error: error.message };

  const rows = parsed.data.items.map((item, index) => ({
    id: randomUUID(),
    combo_id: id,
    food_id: item.foodId,
    grams: item.grams,
    portion_label: item.portionLabel ?? null,
    position: index,
  }));

  const { error: itemsError } = await supabase
    .from("food_combo_items")
    .insert(rows);
  if (itemsError) return { ok: false, error: itemsError.message };

  return { ok: true, id };
}

export async function listCombos(): Promise<ComboSummary[]> {
  if (!canUseRemoteBackend()) return [];
  const supabase = tryCreateClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("food_combos")
    .select(
      "id, name, food_combo_items(food_id, grams, portion_label, position, foods(name))",
    )
    .is("deleted_at", null)
    .order("name");

  if (error) throw new Error(error.message);

  return (data ?? []).map((combo) => {
    const itemsRaw = (combo.food_combo_items ?? []) as {
      food_id: string;
      grams: number;
      portion_label: string | null;
      position: number;
      foods: { name: string } | { name: string }[] | null;
    }[];

    const items = [...itemsRaw]
      .sort((a, b) => a.position - b.position)
      .map((item) => {
        const foods = Array.isArray(item.foods)
          ? item.foods[0] ?? null
          : item.foods;
        return {
          food_id: item.food_id,
          grams: Number(item.grams),
          portion_label: item.portion_label,
          foods,
        };
      });

    return { id: combo.id, name: combo.name, items };
  });
}

/** Expand a combo into separate food_log lines for a meal. */
export async function logCombo(input: {
  comboId: string;
  date: string;
  meal: Meal;
}): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  if (!canUseRemoteBackend()) {
    return { ok: false, error: "Combos sync when the server is connected." };
  }
  const supabase = tryCreateClient();
  if (!supabase) {
    return { ok: false, error: "Combos sync when the server is connected." };
  }
  const { data, error } = await supabase
    .from("food_combo_items")
    .select("food_id, grams, portion_label, position")
    .eq("combo_id", input.comboId)
    .is("deleted_at", null)
    .order("position");

  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Combo is empty" };

  // Side by side, so a big combo is no slower than a small one.
  const results = await Promise.all(
    data.map((item) =>
      saveFoodLog({
        date: input.date,
        meal: input.meal,
        foodId: item.food_id,
        grams: Number(item.grams),
        portionLabel: item.portion_label,
      }),
    ),
  );
  const failed = results.find((result) => !result.ok);
  if (failed && !failed.ok) return { ok: false, error: failed.error };
  return { ok: true, count: results.length };
}

export async function saveComboFromMealLogs(input: {
  name: string;
  date: string;
  meal: Meal;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!canUseRemoteBackend()) {
    return { ok: false, error: "Combos sync when the server is connected." };
  }
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return { ok: false, error: "Not signed in" };

  const { data, error } = await supabase
    .from("food_logs")
    .select("food_id, grams, portion_label")
    .eq("user_id", user.id)
    .eq("date", input.date)
    .eq("meal", input.meal)
    .is("deleted_at", null)
    .not("food_id", "is", null);

  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "No items in that meal" };

  return saveCombo({
    name: input.name,
    items: data.map((row) => ({
      foodId: row.food_id as string,
      grams: Number(row.grams),
      portionLabel: row.portion_label,
    })),
  });
}
