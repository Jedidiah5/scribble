/**
 * Import FAO/INFOODS West African Food Composition Table 2019 into public.foods.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/import-wafct.ts path/to/WAFCT_2019.xlsx
 *   npx tsx --env-file=.env.local scripts/import-wafct.ts path/to/WAFCT_2019.xlsx --dry-run
 *
 * Download: https://www.fao.org/fileadmin/user_upload/faoweb/2020/WAFCT_2019.xlsx
 *
 * Sheet used: "05 NV_sum_57 (per 100g EP)" — per 100 g edible portion, 57 components.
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

const NV_SHEET = "05 NV_sum_57 (per 100g EP)";
const DATA_START_ROW = 3; // 0=EN headers, 1=FR headers, 2=INFOODS codes

function usage(): never {
  console.error(
    "Usage: npx tsx scripts/import-wafct.ts <path-to-wafct.xlsx> [--dry-run]",
  );
  process.exit(1);
}

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function findCol(headers: unknown[], matchers: string[]): number {
  for (let i = 0; i < headers.length; i++) {
    const h = normalizeHeader(headers[i]);
    if (matchers.some((m) => h === m || h.startsWith(m))) return i;
  }
  throw new Error(`Missing WAFCT column matching: ${matchers.join(" | ")}`);
}

/** Prefer English name; strip trailing country recipe annotations lightly. */
function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

function parseWafct(path: string): FoodRow[] {
  const workbook = XLSX.readFile(path);
  const sheet = workbook.Sheets[NV_SHEET];
  if (!sheet) {
    throw new Error(
      `Sheet "${NV_SHEET}" not found. Found: ${workbook.SheetNames.join(", ")}`,
    );
  }

  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: null,
  });
  if (rows.length < DATA_START_ROW + 1) {
    throw new Error("WAFCT nutrient sheet looks empty");
  }

  const headers = rows[0] ?? [];
  const iCode = findCol(headers, ["code"]);
  const iName = findCol(headers, ["food name in english"]);
  const iKcal = findCol(headers, ["energy (kcal)"]);
  const iProtein = findCol(headers, ["protein, total"]);
  const iFat = findCol(headers, ["fat, total"]);
  const iCarbs = findCol(headers, [
    "carbohydrate, available",
    "carbohydrate, available; calculated by difference",
  ]);
  const iFibre = findCol(headers, ["fibre, total dietary", "fibre, total"]);

  const out: FoodRow[] = [];
  const seen = new Set<string>();

  for (let r = DATA_START_ROW; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const code = String(row[iCode] ?? "").trim();
    // Skip food-group banner rows (no numeric-ish code like 01_001)
    if (!/^\d+[_.-]/.test(code)) continue;
    const name = cleanName(String(row[iName] ?? ""));
    if (!name) continue;
    if (seen.has(code)) continue;
    seen.add(code);

    out.push({
      name,
      brand: null,
      barcode: null,
      aliases: [],
      region: "NG",
      source: "wafct",
      source_ref: code,
      kcal_per_100g: requireNutrient(row[iKcal]),
      protein_per_100g: requireNutrient(row[iProtein]),
      carbs_per_100g: requireNutrient(row[iCarbs]),
      fat_per_100g: requireNutrient(row[iFat]),
      fibre_per_100g: requireNutrient(row[iFibre]),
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

  console.log(`Reading WAFCT from ${path}`);
  const foods = parseWafct(path);
  console.log(
    `Parsed ${foods.length} foods (region NG, source wafct, confidence lab)`,
  );

  if (foods.length === 0) {
    console.error("No foods parsed — aborting");
    process.exit(1);
  }

  const sample =
    foods.find((f) => /egusi|iyan|yam|garri|jollof/i.test(f.name)) ?? foods[0];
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
