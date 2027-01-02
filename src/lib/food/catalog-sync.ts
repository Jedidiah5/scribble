import type { SupabaseClient } from "@supabase/supabase-js";

import {
  CATALOG_FOODS,
  CATALOG_PORTIONS,
  CATALOG_RECIPE_INGREDIENTS,
  type CatalogFood,
} from "@/lib/local/catalog-data";
import { listOf, loadCountryList } from "@/lib/local/country-foods";
import type { Database } from "@/types/database";
import { matchesCatalog } from "./server-catalog";

type Admin = SupabaseClient<Database>;

const byId = new Map(CATALOG_FOODS.map((food) => [food.id, food]));

export async function catalogFood(id: string): Promise<CatalogFood | null> {
  const list = listOf(id);
  if (!list) return byId.get(id) ?? null;
  return (await loadCountryList(list)).foods.find((food) => food.id === id) ?? null;
}

/** The database only knows these places. */
const REGIONS = new Set(["NG", "UK", "US"]);

async function findShared(admin: Admin, food: CatalogFood) {
  const { data, error } = await admin
    .from("foods")
    .select("id, name, aliases, kcal_per_100g")
    .eq("source", food.source)
    .eq("source_ref", food.source_ref)
    .is("owner_id", null)
    .is("deleted_at", null)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");

/**
 * Put one shipped food into the shared `foods` table, with its recipe and
 * portions, and return its id there. Safe to run any number of times. Rows the
 * server already has keep their id, so old diary entries still point at them.
 */
export async function syncCatalogFood(
  admin: Admin,
  food: CatalogFood,
  done = new Map<string, string>(),
): Promise<string> {
  const known = done.get(food.id);
  if (known) return known;

  const aliases = food.aliases.map((alias) => alias.toLowerCase());
  const row = {
    name: food.name,
    aliases,
    region: REGIONS.has(food.region) ? food.region : "OTHER",
    confidence: food.confidence,
    kcal_per_100g: food.kcal_per_100g,
    protein_per_100g: food.protein_per_100g,
    carbs_per_100g: food.carbs_per_100g,
    fat_per_100g: food.fat_per_100g,
    fibre_per_100g: food.fibre_per_100g,
    is_recipe: food.is_recipe,
    cooked_yield_g: food.cooked_yield_g,
  };

  let existing = await findShared(admin, food);
  let changed = false;
  if (!existing) {
    const { error } = await admin.from("foods").insert({
      id: food.id,
      ...row,
      brand: null,
      barcode: null,
      source: food.source,
      source_ref: food.source_ref,
      owner_id: null,
    });
    // 23505: someone else added it a moment ago.
    if (error && error.code !== "23505") throw new Error(error.message);
    existing = await findShared(admin, food);
    if (!existing) throw new Error(`Could not add ${food.name}`);
    changed = true;
  } else if (!matchesCatalog(existing, food) || !sameList(existing.aliases ?? [], aliases)) {
    const { error } = await admin
      .from("foods")
      .update({ ...row, updated_at: new Date().toISOString() })
      .eq("id", existing.id);
    if (error) throw new Error(error.message);
    changed = true;
  }
  const id = existing.id;
  done.set(food.id, id);

  // Someone is waiting to log this, so nothing here queues behind anything else.
  await Promise.all([
    changed && food.is_recipe ? syncRecipe(admin, food, id, done) : null,
    syncPortions(admin, food, id),
  ]);
  return id;
}

async function syncRecipe(
  admin: Admin,
  food: CatalogFood,
  id: string,
  done: Map<string, string>,
): Promise<void> {
  const lines = CATALOG_RECIPE_INGREDIENTS.filter((line) => line.recipeFoodId === food.id);
  const rows = (
    await Promise.all(
      lines.map(async (line) => {
        const ingredient = byId.get(line.ingredientFoodId);
        if (!ingredient) return null;
        return {
          id: crypto.randomUUID(),
          recipe_food_id: id,
          ingredient_food_id: await syncCatalogFood(admin, ingredient, done),
          grams: line.grams,
          role: line.role,
        };
      }),
    )
  ).filter((row) => row != null);
  const old = await admin
    .from("recipe_ingredients")
    .update({ deleted_at: new Date().toISOString() })
    .eq("recipe_food_id", id)
    .is("deleted_at", null);
  if (old.error) throw new Error(old.error.message);
  const added = await admin.from("recipe_ingredients").insert(rows);
  if (added.error) throw new Error(added.error.message);
}

async function syncPortions(admin: Admin, food: CatalogFood, id: string): Promise<void> {
  const list = listOf(food.id);
  const all = list ? (await loadCountryList(list)).portions : CATALOG_PORTIONS;
  const wanted = all.filter((portion) => portion.foodId === food.id);
  if (wanted.length === 0) return;
  const { data, error } = await admin
    .from("food_portions")
    .select("id, unit_name, grams")
    .eq("food_id", id)
    .is("owner_id", null)
    .is("deleted_at", null);
  if (error) throw new Error(error.message);

  const have = new Map((data ?? []).map((row) => [row.unit_name.toLowerCase(), row]));
  const writes = wanted.flatMap((portion) => {
    const key = portion.unit_name.toLowerCase();
    const row = have.get(key);
    have.delete(key);
    if (row && Number(row.grams) === portion.grams) return [];
    return row
      ? admin.from("food_portions").update({ grams: portion.grams }).eq("id", row.id)
      : admin.from("food_portions").insert({
          id: crypto.randomUUID(),
          food_id: id,
          owner_id: null,
          unit_name: portion.unit_name,
          grams: portion.grams,
          calibrated: false,
        });
  });
  // Shared sizes the app no longer ships, such as "wrap" on dry yam flour.
  const dropped = [...have.values()].map((row) =>
    admin
      .from("food_portions")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", row.id),
  );
  for (const result of await Promise.all([...writes, ...dropped])) {
    if (result.error) throw new Error(result.error.message);
  }
}
