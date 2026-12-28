"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import type { FoodSummary } from "./types";

function mapFood(row: {
  id: string;
  name: string;
  brand: string | null;
  aliases: string[] | null;
  region: string;
  source: string;
  confidence: string;
  kcal_per_100g: number | string;
  protein_per_100g: number | string;
  carbs_per_100g: number | string;
  fat_per_100g: number | string;
  fibre_per_100g: number | string;
  is_recipe: boolean;
}): FoodSummary {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    aliases: row.aliases ?? [],
    region: row.region,
    source: row.source,
    confidence: row.confidence as FoodSummary["confidence"],
    kcal_per_100g: Number(row.kcal_per_100g),
    protein_per_100g: Number(row.protein_per_100g),
    carbs_per_100g: Number(row.carbs_per_100g),
    fat_per_100g: Number(row.fat_per_100g),
    fibre_per_100g: Number(row.fibre_per_100g),
    is_recipe: row.is_recipe,
  };
}

/** Active favourite food ids for the signed-in user. */
export async function listFavouriteIds(): Promise<Set<string>> {
  if (!canUseRemoteBackend()) return new Set();
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return new Set();

  const { data, error } = await supabase
    .from("favourites")
    .select("food_id")
    .eq("user_id", user.id)
    .is("deleted_at", null);

  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r) => r.food_id));
}

/** Favourite foods, newest favourite first. */
export async function listFavouriteFoods(): Promise<FoodSummary[]> {
  if (!canUseRemoteBackend()) return [];
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return [];

  const { data, error } = await supabase
    .from("favourites")
    .select(
      "food_id, created_at, foods ( id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe )",
    )
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) throw new Error(error.message);

  const out: FoodSummary[] = [];
  for (const row of data ?? []) {
    const food = row.foods;
    if (!food || Array.isArray(food)) continue;
    out.push(mapFood(food as Parameters<typeof mapFood>[0]));
  }
  return out;
}

export type ToggleFavouriteResult =
  | { ok: true; favourited: boolean }
  | { ok: false; error: string };

/**
 * Star / unstar a food.
 * Hard-deletes on unstar so the unique (user_id, food_id) can be re-inserted
 * (RLS hides soft-deleted rows from select).
 */
export async function toggleFavourite(
  foodId: string,
): Promise<ToggleFavouriteResult> {
  if (!canUseRemoteBackend()) {
    return { ok: false, error: "Favourites sync when the server is connected." };
  }
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return { ok: false, error: "Not signed in" };

  const { data: existing, error: findError } = await supabase
    .from("favourites")
    .select("id")
    .eq("user_id", user.id)
    .eq("food_id", foodId)
    .is("deleted_at", null)
    .maybeSingle();

  if (findError) return { ok: false, error: findError.message };

  if (existing) {
    const { error } = await supabase
      .from("favourites")
      .delete()
      .eq("id", existing.id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, favourited: false };
  }

  const { error } = await supabase.from("favourites").insert({
    id: randomUUID(),
    user_id: user.id,
    food_id: foodId,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, favourited: true };
}
