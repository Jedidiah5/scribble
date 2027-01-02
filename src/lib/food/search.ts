import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { foodName } from "./product-name";
import { findOnServer, mergeWithCatalog, shippedHits } from "./server-catalog";
import type { FoodSummary, LastLog } from "./types";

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
}): KnownFood {
  return {
    id: row.id,
    name: foodName(row),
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

const FOOD_FIELDS =
  "id, name, brand, aliases, region, source, source_ref, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe";

export type KnownFood = FoodSummary & { source_ref?: string | null };

/** The foods this person uses, loaded once so searching them needs no server. */
export type MyFoods = {
  recent: KnownFood[];
  favourites: KnownFood[];
  /** Foods and recipes they made themselves. */
  own: KnownFood[];
};

export const NO_FOODS: MyFoods = { recent: [], favourites: [], own: [] };

const RECENT_FOODS = 20;

type LoggedRow = { foods: unknown } & Partial<Record<keyof LastLog, number | string | null>>;

function lastLog(row: LoggedRow): LastLog | undefined {
  if (!(Number(row.grams) > 0)) return undefined;
  return {
    grams: Number(row.grams),
    portion_label: row.portion_label == null ? null : String(row.portion_label),
    kcal: Number(row.kcal),
    protein: Number(row.protein),
    carbs: Number(row.carbs),
    fat: Number(row.fat),
  };
}

function embeddedFoods(rows: LoggedRow[] | null): KnownFood[] {
  const seen = new Set<string>();
  const out: KnownFood[] = [];
  for (const row of rows ?? []) {
    const { foods } = row;
    if (!foods || Array.isArray(foods)) continue;
    const food = mapFood(foods as Parameters<typeof mapFood>[0]);
    if (seen.has(food.id)) continue;
    seen.add(food.id);
    out.push({ ...food, last: lastLog(row) });
  }
  return out;
}

export async function loadMyFoods(supabase: Client, userId: string): Promise<MyFoods> {
  const [logs, favourites, own] = await Promise.all([
    supabase
      .from("food_logs")
      .select(`created_at, grams, portion_label, kcal, protein, carbs, fat, foods ( ${FOOD_FIELDS} )`)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .not("food_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(80),
    supabase
      .from("favourites")
      .select(`created_at, foods ( ${FOOD_FIELDS} )`)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("foods")
      .select(FOOD_FIELDS)
      .eq("owner_id", userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  const error = logs.error ?? favourites.error ?? own.error;
  if (error) throw new Error(error.message);
  const logged = embeddedFoods(logs.data);
  const lasts = new Map(logged.map((food) => [food.id, food.last]));
  const withLast = (food: KnownFood): KnownFood => ({ ...food, last: lasts.get(food.id) });
  return {
    recent: logged.slice(0, RECENT_FOODS),
    favourites: embeddedFoods(favourites.data).map(withLast),
    own: (own.data ?? []).map(mapFood).map(withLast),
  };
}

/** Stays the same when a food swaps its shipped id for the server's. */
export const sameFoodKey = (food: KnownFood): string =>
  food.source_ref ? `${food.source}|${food.source_ref}` : food.id;

/** Adds what `more` has to the end, so rows already on screen never move. */
export function addFoods<T extends KnownFood>(shown: T[], more: T[], limit: number): T[] {
  const ids = new Set(shown.map((food) => food.id));
  const keys = new Set(shown.map(sameFoodKey));
  const out = [...shown];
  for (const food of more) {
    if (out.length >= limit) break;
    if (ids.has(food.id) || keys.has(sameFoodKey(food))) continue;
    ids.add(food.id);
    keys.add(sameFoodKey(food));
    out.push(food);
  }
  return out;
}

/** Favourites, recents and their own foods first, then the list the app ships. No server. */
export async function searchOnPhone(
  query: string,
  mine: MyFoods,
  limit = 25,
): Promise<KnownFood[]> {
  const q = query.trim();
  if (q.length < 2) return addFoods<KnownFood>([], [...mine.favourites, ...mine.recent], limit);
  const theirs = addFoods<KnownFood>([], [...mine.favourites, ...mine.recent, ...mine.own], 300);
  const lower = q.toLowerCase();
  const used = theirs.filter((food) =>
    [food.name, ...food.aliases].some((text) => text.toLowerCase().includes(lower)),
  );
  return addFoods<KnownFood>(used, await shippedHits(q, limit), limit);
}

/** Scanned products and close spellings. Only the server knows these. */
export async function searchServer(
  supabase: Client,
  query: string,
  limit = 25,
): Promise<KnownFood[]> {
  const { data, error } = await supabase.rpc("search_foods", { q: query.trim(), lim: limit });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Parameters<typeof mapFood>[0][]).map(mapFood);
}

/** Search everything and wait for the server. For voice, which needs one answer. */
export async function searchFoods(
  supabase: Client,
  userId: string,
  query: string,
  limit = 25,
): Promise<FoodSummary[]> {
  const [mine, hits, found] = await Promise.all([
    loadMyFoods(supabase, userId),
    shippedHits(query, limit),
    searchServer(supabase, query, limit),
  ]);
  const onServer = await findOnServer(supabase, hits);
  const lower = query.trim().toLowerCase();
  const used = [...mine.favourites, ...mine.recent].filter((food) =>
    [food.name, ...food.aliases].some((text) => text.toLowerCase().includes(lower)),
  );
  return addFoods<KnownFood>(
    [],
    [...used, ...mergeWithCatalog(query, hits, found, onServer, limit)],
    limit,
  );
}
