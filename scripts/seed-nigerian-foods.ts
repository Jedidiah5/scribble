/**
 * Merge Nigerian search aliases onto imported WAFCT foods.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/seed-nigerian-foods.ts
 *   npx tsx --env-file=.env.local scripts/seed-nigerian-foods.ts --dry-run
 */

import { NIGERIAN_ALIAS_SEEDS } from "../supabase/seed/nigerian-foods";
import { createScriptAdminClient } from "./lib/food-import";

function mergeAliases(existing: string[] | null, next: string[]): string[] {
  const set = new Set(
    [...(existing ?? []), ...next]
      .map((a) => a.trim())
      .filter(Boolean)
      .map((a) => a.toLowerCase()),
  );
  return [...set];
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const supabase = createScriptAdminClient();

  let updated = 0;
  let missing = 0;

  for (const seed of NIGERIAN_ALIAS_SEEDS) {
    const { data, error } = await supabase
      .from("foods")
      .select("id, name, aliases")
      .eq("source", "wafct")
      .eq("source_ref", seed.wafctRef)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      console.warn(`MISSING wafct ${seed.wafctRef} — run import-wafct first`);
      missing += 1;
      continue;
    }

    const aliases = mergeAliases(data.aliases, seed.aliases);
    console.log(
      `${seed.wafctRef} ${data.name.slice(0, 50)} → +[${seed.aliases.join(", ")}]`,
    );

    if (dryRun) continue;

    const { error: updateError } = await supabase
      .from("foods")
      .update({
        aliases,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);

    if (updateError) throw new Error(updateError.message);
    updated += 1;
  }

  console.log(
    dryRun
      ? `Dry run — would update ${NIGERIAN_ALIAS_SEEDS.length - missing} foods (${missing} missing)`
      : `Done. updated=${updated} missing=${missing}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
