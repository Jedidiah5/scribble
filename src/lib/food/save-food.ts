"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { saveLocalFood } from "@/lib/local/catalog";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import { manualFoodSchema, type ManualFoodInput } from "./schemas";
import type { FoodSummary } from "./types";

export type SaveFoodResult =
  | { ok: true; food: FoodSummary }
  | { ok: false; error: string };

/** Save a private user food (owner_id = auth user). Single write entry point. */
export async function saveUserFood(
  raw: ManualFoodInput,
): Promise<SaveFoodResult> {
  const parsed = manualFoodSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid food",
    };
  }

  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const input = parsed.data;
  const id = randomUUID();
  const row = {
    id,
    name: input.name,
    brand: input.brand?.trim() ? input.brand.trim() : null,
    barcode: null,
    aliases: [] as string[],
    region: "OTHER" as const,
    source: "user" as const,
    source_ref: `user:${id}`,
    kcal_per_100g: input.kcalPer100g,
    protein_per_100g: input.proteinPer100g,
    carbs_per_100g: input.carbsPer100g,
    fat_per_100g: input.fatPer100g,
    fibre_per_100g: input.fibrePer100g ?? 0,
    confidence: "estimate" as const,
    owner_id: user.id,
    is_recipe: false,
    cooked_yield_g: null,
  };

  const food: FoodSummary = {
    id,
    name: row.name,
    brand: row.brand,
    aliases: [],
    region: row.region,
    source: row.source,
    confidence: row.confidence,
    kcal_per_100g: row.kcal_per_100g,
    protein_per_100g: row.protein_per_100g,
    carbs_per_100g: row.carbs_per_100g,
    fat_per_100g: row.fat_per_100g,
    fibre_per_100g: row.fibre_per_100g,
    is_recipe: false,
  };

  await saveLocalFood({ ...food, ownerId: user.id });

  if (!canUseRemoteBackend()) {
    return { ok: true, food };
  }

  const supabase = tryCreateClient();
  if (!supabase) return { ok: true, food };

  const { error } = await supabase.from("foods").insert(row);
  if (error) return { ok: false, error: error.message };

  return { ok: true, food };
}
