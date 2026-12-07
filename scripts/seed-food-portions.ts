/**
 * Seed default shared food_portions (calibrated = false).
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/seed-food-portions.ts
 *   npx tsx --env-file=.env.local scripts/seed-food-portions.ts --dry-run
 */

import { randomUUID } from "node:crypto";

import { NIGERIAN_ALIAS_SEEDS } from "../supabase/seed/nigerian-foods";
import { NIGERIAN_RECIPES } from "../supabase/seed/nigerian-recipes";
import {
  DEFAULT_PORTIONS,
  PORTIONS_BY_SOURCE_REF,
  portionSourceRefs,
  type PortionSpec,
} from "../supabase/seed/food-portions";
import { createScriptAdminClient } from "./lib/food-import";

function portionsFor(sourceRef: string): PortionSpec[] {
  return PORTIONS_BY_SOURCE_REF[sourceRef] ?? DEFAULT_PORTIONS;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const supabase = createScriptAdminClient();

  const refs = portionSourceRefs(
    NIGERIAN_ALIAS_SEEDS.map((s) => s.wafctRef),
    NIGERIAN_RECIPES.map((r) => r.sourceRef),
  );

  const { data: foods, error } = await supabase
    .from("foods")
    .select("id, name, source, source_ref")
    .in("source_ref", refs)
    .is("deleted_at", null)
    .is("owner_id", null);

  if (error) throw new Error(error.message);

  let inserted = 0;
  let skipped = 0;

  for (const food of foods ?? []) {
    const ref = food.source_ref as string;
    const specs = portionsFor(ref);

    const { data: existing, error: existingError } = await supabase
      .from("food_portions")
      .select("unit_name")
      .eq("food_id", food.id)
      .is("deleted_at", null)
      .is("owner_id", null);

    if (existingError) throw new Error(existingError.message);

    const have = new Set((existing ?? []).map((p) => p.unit_name));
    const toAdd = specs.filter((s) => !have.has(s.unitName));

    console.log(
      `${food.source_ref} ${food.name.slice(0, 40)} → ${toAdd.length} new portions`,
    );

    if (dryRun || toAdd.length === 0) {
      skipped += specs.length - toAdd.length;
      continue;
    }

    const rows = toAdd.map((s) => ({
      id: randomUUID(),
      food_id: food.id,
      owner_id: null,
      unit_name: s.unitName,
      grams: s.grams,
      calibrated: false,
    }));

    const { error: insertError } = await supabase
      .from("food_portions")
      .insert(rows);
    if (insertError) throw new Error(insertError.message);
    inserted += rows.length;
  }

  console.log(
    dryRun
      ? `Dry run — ${refs.length} foods considered`
      : `Done. inserted=${inserted} already-present≈${skipped}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
