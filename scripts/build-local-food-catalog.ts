/**
 * Build the food catalogue that ships with the app.
 *
 * Lab values come from WAFCT 2019 and CoFID 2021. Nigerian names, dishes,
 * packaged foods and portions come from supabase/seed.
 *
 * After editing the seed files, no spreadsheets are needed:
 *   npm run build:local-catalog
 *
 * To read the lab tables again:
 *   npx tsx scripts/build-local-food-catalog.ts \
 *     --wafct /tmp/scribble-data/WAFCT_2019.xlsx \
 *     --cofid /tmp/scribble-data/CoFID_2021.xlsx
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

import { requireNutrient } from "./lib/food-import";
import { NIGERIAN_ALIAS_SEEDS } from "../supabase/seed/nigerian-foods";
import { NIGERIAN_RECIPES } from "../supabase/seed/nigerian-recipes";
import { NIGERIAN_DISHES, NIGERIAN_DISH_PORTIONS } from "../supabase/seed/nigerian-dishes";
import { PACKAGED_FOODS } from "../supabase/seed/packaged-foods";
import { PORTIONS_BY_SOURCE_REF, type PortionSpec } from "../supabase/seed/food-portions";

const OUT_DIR = resolve("src/lib/local/data");

type CatalogFood = {
  id: string;
  name: string;
  brand: null;
  aliases: string[];
  region: "NG" | "UK";
  source: "wafct" | "cofid" | "recipe" | "user";
  source_ref: string;
  confidence: "lab" | "recipe" | "label" | "estimate";
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  is_recipe: boolean;
  cooked_yield_g: number | null;
};

type CatalogIngredient = {
  recipeFoodId: string;
  ingredientFoodId: string;
  grams: number;
  role: "oil" | "base" | "other" | null;
};

type CatalogPortion = {
  id: string;
  foodId: string;
  unit_name: string;
  grams: number;
  calibrated: false;
};

function argValue(flag: string): string | null {
  const i = process.argv.indexOf(flag);
  if (i === -1) return null;
  return process.argv[i + 1] ?? null;
}

function uuidFrom(key: string): string {
  const hash = createHash("sha1").update(`scribble-local:${key}`).digest();
  hash[6] = (hash[6]! & 0x0f) | 0x50;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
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
  throw new Error(`Missing column matching: ${matchers.join(" | ")}`);
}

function parseWafct(path: string): CatalogFood[] {
  const workbook = XLSX.readFile(path);
  const sheet = workbook.Sheets["05 NV_sum_57 (per 100g EP)"];
  if (!sheet) throw new Error("WAFCT nutrient sheet missing");
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: null,
  });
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

  const out: CatalogFood[] = [];
  const seen = new Set<string>();

  for (let r = 3; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const code = String(row[iCode] ?? "").trim();
    if (!/^\d+[_.-]/.test(code)) continue;
    const name = String(row[iName] ?? "")
      .replace(/\s+/g, " ")
      .trim();
    if (!name || seen.has(code)) continue;
    seen.add(code);
    out.push({
      id: uuidFrom(`wafct:${code}`),
      name,
      brand: null,
      aliases: [],
      region: "NG",
      source: "wafct",
      source_ref: code,
      confidence: "lab",
      kcal_per_100g: requireNutrient(row[iKcal]),
      protein_per_100g: requireNutrient(row[iProtein]),
      carbs_per_100g: requireNutrient(row[iCarbs]),
      fat_per_100g: requireNutrient(row[iFat]),
      fibre_per_100g: requireNutrient(row[iFibre]),
      is_recipe: false,
      cooked_yield_g: null,
    });
  }
  return out;
}

function parseCoFid(path: string): CatalogFood[] {
  const workbook = XLSX.readFile(path);
  const sheet = workbook.Sheets["1.3 Proximates"];
  if (!sheet) throw new Error("CoFID Proximates sheet missing");
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: null,
  });
  const headers = rows[0] ?? [];
  const col = (name: string) => {
    const i = headers.findIndex(
      (h) => String(h ?? "").trim().toLowerCase() === name.toLowerCase(),
    );
    if (i === -1) throw new Error(`Missing CoFID column: ${name}`);
    return i;
  };
  const iCode = col("Food Code");
  const iName = col("Food Name");
  const iProtein = col("Protein (g)");
  const iFat = col("Fat (g)");
  const iCarbs = col("Carbohydrate (g)");
  const iKcal = col("Energy (kcal) (kcal)");
  const iNsp = col("NSP (g)");
  const iAoac = col("AOAC fibre (g)");

  const out: CatalogFood[] = [];
  const seen = new Set<string>();
  for (let r = 3; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const code = String(row[iCode] ?? "").trim();
    const name = String(row[iName] ?? "").trim();
    if (!code || !name || seen.has(code)) continue;
    seen.add(code);
    const fibreAoac = requireNutrient(row[iAoac], Number.NaN);
    const fibreNsp = requireNutrient(row[iNsp], Number.NaN);
    const fibre = Number.isFinite(fibreAoac)
      ? fibreAoac
      : Number.isFinite(fibreNsp)
        ? fibreNsp
        : 0;
    out.push({
      id: uuidFrom(`cofid:${code}`),
      name,
      brand: null,
      aliases: [],
      region: "UK",
      source: "cofid",
      source_ref: code,
      confidence: "lab",
      kcal_per_100g: requireNutrient(row[iKcal]),
      protein_per_100g: requireNutrient(row[iProtein]),
      carbs_per_100g: requireNutrient(row[iCarbs]),
      fat_per_100g: requireNutrient(row[iFat]),
      fibre_per_100g: fibre,
      is_recipe: false,
      cooked_yield_g: null,
    });
  }
  return out;
}

function computeRecipe(
  lines: { food: CatalogFood; grams: number; role?: "oil" | "base" | "other" }[],
  cookedYieldG: number,
) {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fibre = 0;
  for (const line of lines) {
    const f = line.grams / 100;
    kcal += line.food.kcal_per_100g * f;
    protein += line.food.protein_per_100g * f;
    carbs += line.food.carbs_per_100g * f;
    fat += line.food.fat_per_100g * f;
    fibre += line.food.fibre_per_100g * f;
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

function readLabFoods(): CatalogFood[] {
  const wafctPath = argValue("--wafct");
  const cofidPath = argValue("--cofid");
  if (wafctPath && cofidPath) {
    return [...parseWafct(resolve(wafctPath)), ...parseCoFid(resolve(cofidPath))];
  }
  const shipped = JSON.parse(readFileSync(`${OUT_DIR}/foods.json`, "utf8")) as CatalogFood[];
  return shipped.filter((food) => food.source === "wafct" || food.source === "cofid");
}

/** Within 15% of 4P + 4C + 9F, plus the 2 kcal per gram WAFCT gives fibre. */
function checkAtwater(food: CatalogFood) {
  const expected =
    4 * food.protein_per_100g +
    4 * food.carbs_per_100g +
    9 * food.fat_per_100g +
    2 * food.fibre_per_100g;
  if (expected > 0 && Math.abs(food.kcal_per_100g - expected) / expected > 0.15) {
    throw new Error(`Atwater sanity failed for ${food.name}: ${food.kcal_per_100g} vs ${round1(expected)}`);
  }
}

function main() {
  const lab = readLabFoods();
  const byRef = new Map(lab.map((food) => [food.source_ref, food]));
  const portionsByRef: Record<string, PortionSpec[]> = {
    ...PORTIONS_BY_SOURCE_REF,
    ...NIGERIAN_DISH_PORTIONS,
  };

  for (const food of lab) food.aliases = [];
  for (const seed of NIGERIAN_ALIAS_SEEDS) {
    const food = byRef.get(seed.ref);
    if (!food) throw new Error(`No food ${seed.ref} for ${seed.aliases[0]}`);
    food.aliases = seed.aliases;
    if (seed.portions) portionsByRef[seed.ref] = seed.portions;
  }

  const packaged = PACKAGED_FOODS.map((item): CatalogFood => ({
    id: uuidFrom(item.sourceRef),
    name: item.name,
    brand: null,
    aliases: item.aliases,
    region: "NG",
    source: "user",
    source_ref: item.sourceRef,
    confidence: item.confidence,
    kcal_per_100g: item.kcal,
    protein_per_100g: item.protein,
    carbs_per_100g: item.carbs,
    fat_per_100g: item.fat,
    fibre_per_100g: item.fibre,
    is_recipe: false,
    cooked_yield_g: null,
  }));
  for (const [i, food] of packaged.entries()) {
    checkAtwater(food);
    byRef.set(food.source_ref, food);
    portionsByRef[food.source_ref] = PACKAGED_FOODS[i]!.portions;
  }

  const specs = new Map(
    [...NIGERIAN_RECIPES, ...NIGERIAN_DISHES].map((spec) => [spec.sourceRef, spec]),
  );
  const recipes: CatalogFood[] = [];
  const ingredients: CatalogIngredient[] = [];

  /** Dishes can be made of other dishes, so an ingredient is built when it is needed. */
  function resolveFood(ref: string, trail: string[]): CatalogFood {
    const known = byRef.get(ref);
    if (known) return known;
    const spec = specs.get(ref);
    if (!spec) throw new Error(`No food ${ref} (used by ${trail.at(-1) ?? "nothing"})`);
    if (trail.includes(ref)) throw new Error(`Dish loop: ${[...trail, ref].join(" > ")}`);
    const lines = spec.ingredients.map((line) => ({
      ...line,
      food: resolveFood(line.ref, [...trail, ref]),
    }));
    const food: CatalogFood = {
      id: uuidFrom(ref),
      name: spec.name,
      brand: null,
      aliases: spec.aliases,
      region: "NG",
      source: "recipe",
      source_ref: ref,
      confidence: spec.confidence ?? "recipe",
      ...computeRecipe(lines, spec.cookedYieldG),
      is_recipe: true,
      cooked_yield_g: spec.cookedYieldG,
    };
    checkAtwater(food);
    byRef.set(ref, food);
    recipes.push(food);
    for (const line of lines) {
      ingredients.push({
        recipeFoodId: food.id,
        ingredientFoodId: line.food.id,
        grams: line.grams,
        role: line.role ?? null,
      });
    }
    return food;
  }
  for (const ref of specs.keys()) resolveFood(ref, []);

  const isWafct = (food: CatalogFood) => food.source === "wafct";
  const foods = [
    ...lab.filter(isWafct),
    ...recipes,
    ...packaged,
    ...lab.filter((food) => !isWafct(food)),
  ];
  const portions: CatalogPortion[] = Object.entries(portionsByRef).flatMap(([ref, list]) => {
    const food = byRef.get(ref);
    if (!food) throw new Error(`Portions for unknown food ${ref}`);
    return list.map((spec) => ({
      id: uuidFrom(`portion:${ref}:${spec.unitName}`),
      foodId: food.id,
      unit_name: spec.unitName,
      grams: spec.grams,
      calibrated: false as const,
    }));
  });

  mkdirSync(OUT_DIR, { recursive: true });
  const files = { foods, "recipe-ingredients": ingredients, portions };
  const hash = createHash("sha1");
  for (const [name, rows] of Object.entries(files)) {
    const json = `${JSON.stringify(rows)}\n`;
    hash.update(json);
    writeFileSync(`${OUT_DIR}/${name}.json`, json);
  }
  // Phones compare this with the version they last stored (see catalog.ts).
  const version = hash.digest("hex").slice(0, 12);
  writeFileSync(`${OUT_DIR}/version.json`, `${JSON.stringify({ version })}\n`);

  console.log(
    `Wrote ${foods.length} foods (${lab.length} lab, ${recipes.length} dishes, ${packaged.length} packaged), ${ingredients.length} recipe lines, ${portions.length} portions, version ${version}`,
  );
}

main();
