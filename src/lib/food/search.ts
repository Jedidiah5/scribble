import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { findOnServer, mergeWithCatalog, shippedHits } from "./server-catalog";
import type { FoodSummary } from "./types";

type Client = SupabaseClient<Database>;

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
  source_ref?: string | null;
}): FoodSummary & { source_ref?: string | null } {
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
    source_ref: row.source_ref,
  };
}

/** Recent distinct food ids from the user's diary (most recent first). */
export async function fetchRecentFoodIds(
  supabase: Client,
  userId: string,
  limit = 20,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("food_logs")
    .select("food_id, created_at")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .not("food_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(80);

  if (error) throw new Error(error.message);

  const seen = new Set<string>();
  const ids: string[] = [];
  for (const row of data ?? []) {
    const id = row.food_id;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= limit) break;
  }
  return ids;
}

/** Recent foods as summaries, most recent first. */
export async function listRecentFoods(
  supabase: Client,
  userId: string,
  limit = 20,
): Promise<FoodSummary[]> {
  const ids = await fetchRecentFoodIds(supabase, userId, limit);
  return fetchFoodsByIds(supabase, ids);
}

/**
 * True when local search already has a useful hit for the query
 * (exact-ish name/alias contains), so USDA "search online" stays hidden.
 */
export function hasGoodLocalMatch(query: string, foods: FoodSummary[]): boolean {
  const q = query.trim().toLowerCase();
  if (q.length < 2 || foods.length === 0) return false;
  return foods.some((f) => {
    const name = f.name.toLowerCase();
    if (name === q || name.startsWith(q) || name.includes(q)) return true;
    return f.aliases.some((a) => {
      const alias = a.toLowerCase();
      return alias === q || alias.startsWith(q) || alias.includes(q);
    });
  });
}

async function fetchFoodsByIds(
  supabase: Client,
  ids: string[],
): Promise<FoodSummary[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("foods")
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .in("id", ids)
    .is("deleted_at", null);

  if (error) throw new Error(error.message);

  const byId = new Map((data ?? []).map((row) => [row.id, mapFood(row)]));
  return ids.map((id) => byId.get(id)).filter((f): f is FoodSummary => !!f);
}

/**
 * Search shared + own foods.
 * Rank: favourite hits → recent hits → the foods that ship with the app and the
 * server's matches, ranked together. Empty query returns
 * favourites then recents (caller may also show them as separate sections).
 */
export async function searchFoods(
  supabase: Client,
  userId: string,
  query: string,
  limit = 25,
  favouriteIds: Set<string> = new Set(),
): Promise<FoodSummary[]> {
  const q = query.trim();
  const recentIds = await fetchRecentFoodIds(supabase, userId);
  const recentFoods = await fetchFoodsByIds(supabase, recentIds);
  const favouriteFoods =
    favouriteIds.size > 0
      ? await fetchFoodsByIds(supabase, [...favouriteIds])
      : [];

  if (q.length < 2) {
    const seen = new Set<string>();
    const out: FoodSummary[] = [];
    for (const food of [...favouriteFoods, ...recentFoods]) {
      if (seen.has(food.id)) continue;
      seen.add(food.id);
      out.push(food);
      if (out.length >= limit) break;
    }
    return out;
  }

  const qLower = q.toLowerCase();
  const matches = (f: FoodSummary) =>
    f.name.toLowerCase().includes(qLower) ||
    f.aliases.some((a) => a.toLowerCase().includes(qLower));

  const favouriteHits = favouriteFoods.filter(matches);
  const recentHits = recentFoods.filter(matches);

  const [{ data: rpcData, error: rpcError }, { hits, onServer }] = await Promise.all([
    supabase.rpc("search_foods", { q, lim: limit }),
    shippedHits(q, limit).then(async (hits) => ({
      hits,
      onServer: await findOnServer(supabase, hits),
    })),
  ]);

  let ranked: ReturnType<typeof mapFood>[] = [];
  if (!rpcError && rpcData) {
    ranked = (rpcData as Parameters<typeof mapFood>[0][]).map(mapFood);
  } else {
    // Fallback if RPC not applied yet
    const { data, error } = await supabase
      .from("foods")
      .select(
        "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe, source_ref",
      )
      .is("deleted_at", null)
      .or(`name.ilike.%${q}%,aliases.cs.{"${q}"}`)
      .limit(limit);
    if (error) throw new Error(error.message);
    ranked = (data ?? []).map(mapFood);
  }

  const seen = new Set<string>();
  const out: FoodSummary[] = [];
  for (const food of [...favouriteHits, ...recentHits, ...mergeWithCatalog(q, hits, ranked, onServer, limit)]) {
    if (seen.has(food.id)) continue;
    seen.add(food.id);
    out.push(food);
    if (out.length >= limit) break;
  }
  return out;
}
