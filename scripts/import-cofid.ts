/**
 * Import McCance & Widdowson's CoFID Excel into public.foods.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/import-cofid.ts path/to/CoFID.xlsx
 *   npx tsx --env-file=.env.local scripts/import-cofid.ts path/to/CoFID.xlsx --dry-run
 *
 * Download: https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid
 *
 * Why xlsx: CoFID ships as an Excel workbook; sheet "1.3 Proximates" holds macros per 100 g.
 */

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

import {
  createScriptAdminClient,
  requireNutrient,
  upsertFoodsBySourceRef,
  type FoodRow,
} from "./lib/food-import";

const PROXIMATES_SHEET = "1.3 Proximates";
const HEADER_ROWS = 3;

function usage(): never {
  console.error(
    "Usage: npx tsx scripts/import-cofid.ts <path-to-cofid.xlsx> [--dry-run]",
  );
  process.exit(1);
}

function colIndex(headers: unknown[], name: string): number {
  const i = headers.findIndex(
    (h) => String(h ?? "").trim().toLowerCase() === name.toLowerCase(),
  );
  if (i === -1) throw new Error(`Missing CoFID column: ${name}`);
  return i;
}

function parseCoFid(path: string): FoodRow[] {
  const workbook = XLSX.readFile(path);
  const sheet = workbook.Sheets[PROXIMATES_SHEET];
  if (!sheet) {
    throw new Error(
      `Sheet "${PROXIMATES_SHEET}" not found. Found: ${workbook.SheetNames.join(", ")}`,
    );
  }

  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: null,
  });
  if (rows.length < HEADER_ROWS + 1) {
    throw new Error("CoFID Proximates sheet looks empty");
  }

  const headers = rows[0] ?? [];
  const iCode = colIndex(headers, "Food Code");
  const iName = colIndex(headers, "Food Name");
  const iProtein = colIndex(headers, "Protein (g)");
  const iFat = colIndex(headers, "Fat (g)");
  const iCarbs = colIndex(headers, "Carbohydrate (g)");
  const iKcal = colIndex(headers, "Energy (kcal) (kcal)");
  const iNsp = colIndex(headers, "NSP (g)");
  const iAoac = colIndex(headers, "AOAC fibre (g)");

  const out: FoodRow[] = [];
  const seen = new Set<string>();

  for (let r = HEADER_ROWS; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const code = String(row[iCode] ?? "").trim();
    const name = String(row[iName] ?? "").trim();
    if (!code || !name) continue;
    if (seen.has(code)) continue;
    seen.add(code);

    const fibreAoac = requireNutrient(row[iAoac], Number.NaN);
    const fibreNsp = requireNutrient(row[iNsp], Number.NaN);
    const fibre = Number.isFinite(fibreAoac)
      ? fibreAoac
      : Number.isFinite(fibreNsp)
        ? fibreNsp
        : 0;

    out.push({
      name,
      brand: null,
      barcode: null,
      aliases: [],
      region: "UK",
      source: "cofid",
      source_ref: code,
      kcal_per_100g: requireNutrient(row[iKcal]),
      protein_per_100g: requireNutrient(row[iProtein]),
      carbs_per_100g: requireNutrient(row[iCarbs]),
      fat_per_100g: requireNutrient(row[iFat]),
      fibre_per_100g: fibre,
      confidence: "lab",
      owner_id: null,
      is_recipe: false,
      cooked_yield_g: null,
    });
  }

  return out;
}

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--dry-run");
  const dryRun = process.argv.includes("--dry-run");
  const fileArg = args[0];
  if (!fileArg) usage();

  const path = resolve(fileArg);
  if (!existsSync(path)) {
    console.error(`File not found: ${path}`);
    process.exit(1);
  }

  console.log(`Reading CoFID from ${path}`);
  const foods = parseCoFid(path);
  console.log(`Parsed ${foods.length} foods (region UK, source cofid, confidence lab)`);

  if (foods.length === 0) {
    console.error("No foods parsed — aborting");
    process.exit(1);
  }

  const sample = foods.find((f) => /baked beans/i.test(f.name)) ?? foods[0];
  console.log(
    `Sample: ${sample?.name} [${sample?.source_ref}] ${sample?.kcal_per_100g} kcal / ${sample?.protein_per_100g}P ${sample?.carbs_per_100g}C ${sample?.fat_per_100g}F`,
  );

  if (dryRun) {
    console.log("Dry run — not writing to Supabase");
    return;
  }

  const supabase = createScriptAdminClient();
  const { inserted, updated } = await upsertFoodsBySourceRef(supabase, foods);
  console.log(`Done. inserted=${inserted} updated=${updated}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
