/**
 * Put the Nigerian dishes, packaged foods, search names and portions that ship
 * with the app into the shared `foods` tables. Safe to run again: it adds what
 * is missing, updates what changed and leaves the rest. Run it after
 * import:wafct and import:cofid, and after every change to supabase/seed.
 *
 *   npm run seed:catalog -- --dry-run
 *   npm run seed:catalog
 */

import { catalogFood, syncCatalogFood } from "../src/lib/food/catalog-sync";
import { matchesCatalog } from "../src/lib/food/server-catalog";
import { CATALOG_FOODS, CATALOG_PORTIONS } from "../src/lib/local/catalog-data";
import { createScriptAdminClient } from "./lib/food-import";

async function main() {
  const admin = createScriptAdminClient();
  const withPortions = new Set(CATALOG_PORTIONS.map((portion) => portion.foodId));
  const foods = CATALOG_FOODS.filter(
    (food) =>
      food.source === "recipe" ||
      food.source === "user" ||
      food.aliases.length > 0 ||
      withPortions.has(food.id),
  );

  if (process.argv.includes("--dry-run")) {
    let missing = 0;
    let changed = 0;
    for (const food of foods) {
      const { data, error } = await admin
        .from("foods")
        .select("name, kcal_per_100g")
        .eq("source", food.source)
        .eq("source_ref", food.source_ref)
        .is("owner_id", null)
        .is("deleted_at", null)
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) {
        missing += 1;
        console.log(`add     ${food.name}`);
      } else if (!matchesCatalog(data, food)) {
        changed += 1;
        console.log(`change  ${data.name} (${data.kcal_per_100g}) → ${food.name} (${food.kcal_per_100g})`);
      }
    }
    console.log(`Dry run: ${foods.length} foods checked, ${missing} to add, ${changed} to change.`);
    return;
  }

  const done = new Map<string, string>();
  for (const [i, food] of foods.entries()) {
    await syncCatalogFood(admin, (await catalogFood(food.id))!, done);
    if ((i + 1) % 25 === 0) console.log(`${i + 1}/${foods.length}`);
  }
  console.log(`Done. ${foods.length} foods are up to date.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
