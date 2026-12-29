/**
 * Build the on-device food catalog used by Local Mode.
 *
 * Nutrient values come only from WAFCT 2019 and CoFID 2021.
 * Nigerian aliases, recipes, and portions come from supabase/seed.
 *
 * Usage:
 *   npx tsx scripts/build-local-food-catalog.ts \
 *     --wafct /tmp/scribble-data/WAFCT_2019.xlsx \
 *     --cofid /tmp/scribble-data/CoFID_2021.xlsx
 */

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

import { requireNutrient } from "./lib/food-import";
import { NIGERIAN_ALIAS_SEEDS } from "../supabase/seed/nigerian-foods";
import { NIGERIAN_RECIPES } from "../supabase/seed/nigerian-recipes";
import {
  DEFAULT_PORTIONS,
  PORTIONS_BY_SOURCE_REF,
  portionSourceRefs,
} from "../supabase/seed/food-portions";

type CatalogFood = {
  id: string;
  name: string;
  brand: null;
  aliases: string[];
  region: "NG" | "UK";
  source: "wafct" | "cofid" | "recipe";
  source_ref: string;
  confidence: "lab" | "recipe";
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

  const aliasByRef = new Map(
    NIGERIAN_ALIAS_SEEDS.map((seed) => [seed.wafctRef, seed.aliases]),
  );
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
      aliases: aliasByRef.get(code) ?? [],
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

function main() {
  const wafctPath = argValue("--wafct");
  const cofidPath = argValue("--cofid");
  if (!wafctPath || !cofidPath) {
    console.error(
      "Usage: npx tsx scripts/build-local-food-catalog.ts --wafct <file> --cofid <file>",
    );
    process.exit(1);
  }

  const wafct = parseWafct(resolve(wafctPath));
  const cofid = parseCoFid(resolve(cofidPath));
  const byRef = new Map(wafct.map((food) => [food.source_ref, food]));

  const recipes: CatalogFood[] = [];
  const ingredients: CatalogIngredient[] = [];

  for (const recipe of NIGERIAN_RECIPES) {
    const lines = recipe.ingredients.map((ing) => {
      const food = byRef.get(ing.wafctRef);
      if (!food) {
        throw new Error(`Missing WAFCT ingredient ${ing.wafctRef} for ${recipe.name}`);
      }
      return { food, grams: ing.grams, role: ing.role };
    });
    const macros = computeRecipe(lines, recipe.cookedYieldG);
    const expected =
      4 * macros.protein_per_100g +
      4 * macros.carbs_per_100g +
      9 * macros.fat_per_100g;
    if (
      expected > 0 &&
      Math.abs(macros.kcal_per_100g - expected) / expected > 0.15
    ) {
      throw new Error(`Atwater sanity failed for ${recipe.name}`);
    }
    const id = uuidFrom(recipe.sourceRef);
    recipes.push({
      id,
      name: recipe.name,
      brand: null,
      aliases: recipe.aliases,
      region: "NG",
      source: "recipe",
      source_ref: recipe.sourceRef,
      confidence: "recipe",
      ...macros,
      is_recipe: true,
      cooked_yield_g: recipe.cookedYieldG,
    });
    for (const line of lines) {
      ingredients.push({
        recipeFoodId: id,
        ingredientFoodId: line.food.id,
        grams: line.grams,
        role: line.role ?? null,
      });
    }
  }

  const foods = [...wafct, ...recipes, ...cofid];
  const foodByRef = new Map(foods.map((food) => [food.source_ref, food]));
  const portionRefs = portionSourceRefs(
    NIGERIAN_ALIAS_SEEDS.map((s) => s.wafctRef),
    NIGERIAN_RECIPES.map((r) => r.sourceRef),
  );
  const portions: CatalogPortion[] = [];
  for (const ref of portionRefs) {
    const food = foodByRef.get(ref);
    if (!food) continue;
    const specs = PORTIONS_BY_SOURCE_REF[ref] ?? DEFAULT_PORTIONS;
    for (const spec of specs) {
      portions.push({
        id: uuidFrom(`portion:${ref}:${spec.unitName}`),
        foodId: food.id,
        unit_name: spec.unitName,
        grams: spec.grams,
        calibrated: false,
      });
    }
  }

  const outDir = resolve("src/lib/local/data");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/foods.json`, `${JSON.stringify(foods)}\n`);
  writeFileSync(
    `${outDir}/recipe-ingredients.json`,
    `${JSON.stringify(ingredients)}\n`,
  );
  writeFileSync(`${outDir}/portions.json`, `${JSON.stringify(portions)}\n`);

  const iyan = foods.find((f) => f.aliases.includes("iyan"));
  const beans = foods.find((f) => /baked beans, canned in tomato sauce/i.test(f.name));
  const jollof = foods.find((f) => f.source_ref === "recipe:jollof");
  console.log(
    `Wrote ${foods.length} foods (${wafct.length} WAFCT, ${recipes.length} recipes, ${cofid.length} CoFID), ${ingredients.length} recipe lines, ${portions.length} portions`,
  );
  console.log("iyan", iyan?.name, iyan?.kcal_per_100g);
  console.log("beans", beans?.name, beans?.kcal_per_100g);
  console.log("jollof", jollof?.kcal_per_100g, jollof?.protein_per_100g);
}

main();
