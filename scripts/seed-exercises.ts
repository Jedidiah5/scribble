/**
 * Upsert shared exercise library (owner_id null) by name.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/seed-exercises.ts
 *   npx tsx --env-file=.env.local scripts/seed-exercises.ts --dry-run
 */

import { randomUUID } from "node:crypto";

import { EXERCISE_SEEDS } from "../supabase/seed/exercises";
import { createScriptAdminClient } from "./lib/food-import";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const supabase = createScriptAdminClient();

  let inserted = 0;
  let updated = 0;

  for (const seed of EXERCISE_SEEDS) {
    const { data: existing, error } = await supabase
      .from("exercises")
      .select("id, name")
      .eq("name", seed.name)
      .is("owner_id", null)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) throw new Error(error.message);

    if (existing) {
      console.log(`UPDATE ${seed.name}`);
      if (!dryRun) {
        const { error: updateError } = await supabase
          .from("exercises")
          .update({
            muscle_group: seed.muscle_group,
            equipment: seed.equipment,
            type: seed.type,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
        if (updateError) throw new Error(updateError.message);
      }
      updated += 1;
      continue;
    }

    console.log(`INSERT ${seed.name}`);
    if (!dryRun) {
      const { error: insertError } = await supabase.from("exercises").insert({
        id: randomUUID(),
        name: seed.name,
        muscle_group: seed.muscle_group,
        equipment: seed.equipment,
        type: seed.type,
        owner_id: null,
      });
      if (insertError) throw new Error(insertError.message);
    }
    inserted += 1;
  }

  console.log(
    `\nDone. inserted=${inserted} updated=${updated}${dryRun ? " (dry-run)" : ""}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
