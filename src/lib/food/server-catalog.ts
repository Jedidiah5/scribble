import type { SupabaseClient } from "@supabase/supabase-js";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import type { CatalogFood } from "@/lib/local/catalog-data";
import { homeRegions, listOf, listsElsewhere, listsFor, loadCountryList } from "@/lib/local/country-foods";
import { rankLocalFoods } from "@/lib/local/search-rank";
import { readCountry } from "@/lib/profile/country";
import { tryCreateClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import type { FoodPortion, FoodSummary } from "./types";

type Client = SupabaseClient<Database>;
type ServerRow = FoodSummary & { source_ref?: string | null };

const refKey = (food: { source: string; source_ref?: string | null }) =>
  `${food.source}|${food.source_ref ?? ""}`;

/** Over a megabyte, so it is fetched on the first search, not with the page. */
const loadShipped = () => import("@/lib/local/catalog-data");

/** The list everyone has, and the one for where they live. */
async function shippedFoods(): Promise<CatalogFood[][]> {
  const lists = listsFor(readCountry());
  const [main, ...extra] = await Promise.all([
    loadShipped().then((catalog) => catalog.CATALOG_FOODS),
    // Without a connection the main list still works.
    ...lists.map((list) => loadCountryList(list).then((found) => found.foods).catch(() => [])),
  ]);
  return [main, ...extra];
}

/** Fetch the lists early, so the first search does not wait for them. */
export const preloadShipped = () => shippedFoods().catch(() => null);

async function shippedFood(id: string): Promise<CatalogFood | undefined> {
  const list = listOf(id);
  const foods = list ? (await loadCountryList(list)).foods : (await loadShipped()).CATALOG_FOODS;
  return foods.find((food) => food.id === id);
}

/** True when the server's row already says what the app ships. */
export function matchesCatalog(
  row: { name: string; kcal_per_100g: number | string },
  food: Pick<CatalogFood, "name" | "kcal_per_100g">,
): boolean {
  return row.name === food.name && Math.abs(Number(row.kcal_per_100g) - food.kcal_per_100g) < 0.05;
}

function summary(food: CatalogFood, id = food.id): FoodSummary {
  return {
    id,
    name: food.name,
    brand: food.brand,
    aliases: food.aliases,
    region: food.region,
    source: food.source,
    confidence: food.confidence,
    kcal_per_100g: food.kcal_per_100g,
    protein_per_100g: food.protein_per_100g,
    carbs_per_100g: food.carbs_per_100g,
    fat_per_100g: food.fat_per_100g,
    fibre_per_100g: food.fibre_per_100g,
    is_recipe: food.is_recipe,
  };
}

/**
 * Put the foods the app ships together with what the server found (the user's
 * own foods, scanned products). A shipped food uses the server's id when the
 * server has it unchanged, otherwise its own id, which `ensureServerFood`
 * swaps for a real one before it is logged.
 */
export function mergeWithCatalog(
  query: string,
  hits: CatalogFood[],
  found: ServerRow[],
  onServer: { id: string; source: string; source_ref: string | null; name: string; kcal_per_100g: number | string }[],
  limit: number,
): FoodSummary[] {
  const shared = new Map(onServer.map((row) => [refKey(row), row]));
  const shippedRefs = new Set(hits.map(refKey));
  const shipped = hits.map((food) => {
    const row = shared.get(refKey(food));
    return summary(food, row && matchesCatalog(row, food) ? row.id : food.id);
  });
  const others = found.filter((food) => !shippedRefs.has(refKey(food)));
  const ranked = rankLocalFoods([...shipped, ...others], query, homeRegions(readCountry()));
  const seen = new Set(ranked.map((food) => food.id));
  // The server also forgives spelling, so keep its looser matches at the end.
  return [...ranked, ...others.filter((food) => !seen.has(food.id))].slice(0, limit);
}

export async function shippedHits(query: string, limit: number): Promise<CatalogFood[]> {
  return rankLocalFoods((await shippedFoods()).flat(), query, homeRegions(readCountry())).slice(0, limit);
}

/**
 * Foods from the lists other countries get, so "poutine" works in London too.
 * Only fetched when the foods from home are not enough.
 */
export async function hitsElsewhere(query: string, limit: number): Promise<CatalogFood[]> {
  const lists = await Promise.all(listsElsewhere(readCountry()).map((list) => loadCountryList(list)));
  return rankLocalFoods(lists.flatMap((list) => list.foods), query, ["US", "CA"]).slice(0, limit);
}

/** Which of these shipped foods the server has, by where they came from. */
export async function findOnServer(supabase: Client, foods: CatalogFood[]) {
  if (foods.length === 0) return [];
  const { data, error } = await supabase
    .from("foods")
    .select("id, source, source_ref, name, kcal_per_100g")
    .in("source_ref", foods.map((food) => food.source_ref))
    .is("owner_id", null)
    .is("deleted_at", null);
  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * The id to log this food under. Diary rows must point at a food the server
 * has, so a shipped food that is missing there is added first.
 */
export async function ensureServerFood(supabase: Client, id: string): Promise<string> {
  const food = await shippedFood(id);
  if (!food) return id;
  const row = (await findOnServer(supabase, [food])).find((r) => refKey(r) === refKey(food));
  if (row && matchesCatalog(row, food)) return row.id;

  const res = await fetch("/api/foods/catalog", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  const json: unknown = await res.json().catch(() => null);
  if (res.ok && json && typeof json === "object" && "id" in json && typeof json.id === "string") {
    return json.id;
  }
  // An older copy on the server is still better than not logging at all.
  if (row) return row.id;
  throw new Error("Couldn't save that food on the server. Try again.");
}

const lookups = new Map<string, Promise<string>>();

/**
 * `ensureServerFood`, once per food. Started when a food is picked and waited
 * for when it is saved, so the time in between is not spent on a blank screen.
 */
export function idToLog(id: string): Promise<string> {
  const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
  if (!supabase) return Promise.resolve(id);
  const started = lookups.get(id);
  if (started) return started;
  const lookup = ensureServerFood(supabase, id);
  lookups.set(id, lookup);
  lookup.catch(() => lookups.delete(id));
  return lookup;
}

/** Usual sizes for a shipped food the server does not have yet. */
export async function catalogPortions(foodId: string): Promise<FoodPortion[]> {
  const list = listOf(foodId);
  const portions = list ? (await loadCountryList(list)).portions : (await loadShipped()).CATALOG_PORTIONS;
  return portions.filter((portion) => portion.foodId === foodId).map(
    ({ id, unit_name, grams, calibrated }) => ({ id, unit_name, grams, calibrated }),
  );
}
