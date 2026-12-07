/**
 * Upsert core Nigerian recipe foods + recipe_ingredients from WAFCT rows.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/seed-nigerian-recipes.ts
 *   npx tsx --env-file=.env.local scripts/seed-nigerian-recipes.ts --dry-run
 */

import { randomUUID } from "node:crypto";

import { NIGERIAN_RECIPES } from "../supabase/seed/nigerian-recipes";
import { createScriptAdminClient } from "./lib/food-import";

type MacroFood = {
  id: string;
  name: string;
  source_ref: string | null;
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
};

function num(v: number | string): number {
  return typeof v === "number" ? v : Number(v);
}

function computePer100(
  ingredients: { food: MacroFood; grams: number }[],
  cookedYieldG: number,
) {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fibre = 0;

  for (const { food, grams } of ingredients) {
    const f = grams / 100;
    kcal += num(food.kcal_per_100g) * f;
    protein += num(food.protein_per_100g) * f;
    carbs += num(food.carbs_per_100g) * f;
    fat += num(food.fat_per_100g) * f;
    fibre += num(food.fibre_per_100g) * f;
  }

  const scale = 100 / cookedYieldG;
  return {
    kcal_per_100g: round1(kcal * scale),
    protein_per_100g: round1(protein * scale),
    carbs_per_100g: round1(carbs * scale),
    fat_per_100g: round1(fat * scale),
    fibre_per_100g: round1(fibre * scale),
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** CONTEXT: kcal within 15% of Atwater 4P+4C+9F */
function sanityOk(macros: {
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
}): boolean {
  const expected =
    4 * macros.protein_per_100g +
    4 * macros.carbs_per_100g +
    9 * macros.fat_per_100g;
  if (expected <= 0) return macros.kcal_per_100g === 0;
  const drift = Math.abs(macros.kcal_per_100g - expected) / expected;
  return drift <= 0.15;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const supabase = createScriptAdminClient();

  const refs = [
    ...new Set(
      NIGERIAN_RECIPES.flatMap((r) => r.ingredients.map((i) => i.wafctRef)),
    ),
  ];

  const { data: ingredientFoods, error: loadError } = await supabase
    .from("foods")
    .select(
      "id, name, source_ref, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g",
    )
    .eq("source", "wafct")
    .in("source_ref", refs)
    .is("deleted_at", null);

  if (loadError) throw new Error(loadError.message);

  const byRef = new Map(
    (ingredientFoods ?? []).map((f) => [f.source_ref as string, f as MacroFood]),
  );

  for (const missing of refs.filter((r) => !byRef.has(r))) {
    console.error(`Missing WAFCT ingredient ${missing}`);
  }
  if (refs.some((r) => !byRef.has(r))) process.exit(1);

  let upserted = 0;

  for (const recipe of NIGERIAN_RECIPES) {
    const lines = recipe.ingredients.map((ing) => ({
      food: byRef.get(ing.wafctRef)!,
      grams: ing.grams,
      role: ing.role,
    }));

    const macros = computePer100(lines, recipe.cookedYieldG);
    if (!sanityOk(macros)) {
      console.error(
        `Sanity check failed for ${recipe.name}:`,
        macros,
        "expected≈",
        round1(
          4 * macros.protein_per_100g +
            4 * macros.carbs_per_100g +
            9 * macros.fat_per_100g,
        ),
      );
      process.exit(1);
    }

    const oilG =
      recipe.ingredients.find((i) => i.role === "oil")?.grams ?? 0;
    console.log(
      `${recipe.name}: ${macros.kcal_per_100g} kcal / ${macros.protein_per_100g}P ${macros.carbs_per_100g}C ${macros.fat_per_100g}F per 100 g (oil ${oilG} g, yield ${recipe.cookedYieldG} g)`,
    );

    if (dryRun) continue;

    const { data: existing, error: findError } = await supabase
      .from("foods")
      .select("id")
      .eq("source", "recipe")
      .eq("source_ref", recipe.sourceRef)
      .is("deleted_at", null)
      .maybeSingle();
    if (findError) throw new Error(findError.message);

    const recipeId = existing?.id ?? randomUUID();
    const foodPayload = {
      name: recipe.name,
      brand: null,
      barcode: null,
      aliases: recipe.aliases.map((a) => a.toLowerCase()),
      region: "NG" as const,
      source: "recipe" as const,
      source_ref: recipe.sourceRef,
      ...macros,
      confidence: "recipe" as const,
      owner_id: null,
      is_recipe: true,
      cooked_yield_g: recipe.cookedYieldG,
      updated_at: new Date().toISOString(),
    };

    if (existing) {
      const { error } = await supabase
        .from("foods")
        .update(foodPayload)
        .eq("id", recipeId);
      if (error) throw new Error(error.message);

      const { error: delError } = await supabase
        .from("recipe_ingredients")
        .update({ deleted_at: new Date().toISOString() })
        .eq("recipe_food_id", recipeId)
        .is("deleted_at", null);
      if (delError) throw new Error(delError.message);
    } else {
      const { error } = await supabase.from("foods").insert({
        id: recipeId,
        ...foodPayload,
      });
      if (error) throw new Error(error.message);
    }

    const ingredientRows = lines.map((line) => ({
      id: randomUUID(),
      recipe_food_id: recipeId,
      ingredient_food_id: line.food.id,
      grams: line.grams,
    }));

    const { error: ingError } = await supabase
      .from("recipe_ingredients")
      .insert(ingredientRows);
    if (ingError) throw new Error(ingError.message);

    upserted += 1;
  }

  console.log(
    dryRun
      ? `Dry run — ${NIGERIAN_RECIPES.length} recipes computed`
      : `Done. upserted=${upserted} recipes`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
