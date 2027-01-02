/**
 * Build the food lists for the United States and Canada. Each is only
 * downloaded by people who live there, so nobody else waits for it.
 *
 * US:     USDA FNDDS 2021-2023, public domain.
 *         https://fdc.nal.usda.gov/download-datasets (FNDDS, JSON)
 * Canada: Canadian Nutrient File 2026, Health Canada, Open Government Licence.
 *         https://open.canada.ca/data/en/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109
 *
 *   npx tsx scripts/build-country-foods.ts \
 *     --fndds /tmp/scribble-data/surveyDownload.json --cnf /tmp/scribble-data/cnf
 */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

import type { CountryRow } from "../src/lib/local/country-foods";
import { NORTH_AMERICA_ALIASES } from "../supabase/seed/north-america-foods";

const OUT_DIR = resolve("src/lib/local/data");
/** Enough ways to count a food without filling the screen. */
const MAX_PORTIONS = 7;

function argValue(flag: string): string {
  const value = process.argv[process.argv.indexOf(flag) + 1];
  if (!process.argv.includes(flag) || !value) throw new Error(`Missing ${flag}`);
  return resolve(value);
}

const round = (value: number, places = 1) => Number(value.toFixed(places));

/** Within a quarter of 4P + 4C + 9F. Alcohol and sugar-free foods do not follow it. */
function adds([, , , kcal, protein, carbs, fat]: CountryRow): boolean {
  const expected = 4 * protein + 4 * carbs + 9 * fat;
  return Math.abs(kcal - expected) <= Math.max(25, expected * 0.25);
}

// ---------- names ----------

/** "Milk, NFS" → "Milk". The survey's "not specified" notes mean nothing to anyone else. */
function cleanName(name: string): string {
  const parts = name
    .replace(/\s+NFS\b/g, ",NFS")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && part !== "NFS" && !/^(NS as to|not further specified)/i.test(part));
  return parts
    .join(", ")
    .replace(/\s*\(include[^)]*\)/gi, "")
    .replace(/\bM\.F\.\)?/g, (found) => (found.endsWith(")") ? "fat)" : "fat"))
    .replace(/\s{2,}/g, " ")
    .trim();
}

// ---------- portions ----------

const UNIT_NAMES: [RegExp, string][] = [
  [/^quantity$/, "serving"],
  [/^(small|small or thin|small or thin\/very thin|thin|very thin) slice$/, "thin slice"],
  [/^(medium or regular|medium|regular) slice$/, "slice"],
  [/^(large or thick|large|thick) slice$/, "thick slice"],
  [/^(piece\/slice|item|whole|whole piece)$/, "piece"],
  [/^miniature.*$/, "mini"],
  [/^small\/regular fillet$/, "fillet"],
  [/^(small|medium|large) single serving bag$/, "$1 bag"],
  [/^regular or 6" submarine$/, '6" sub'],
  [/^personal size pizza$/, "personal pizza"],
  [/^tbsp$/, "tablespoon"],
  [/^tsp$/, "teaspoon"],
];
const NOT_A_UNIT = /cubic inch|surface inch|yields|guideline|calorie|\bbird\b|food guide|crust not|snack-size|any size pizza|^\d/i;

function unitName(raw: string): string | null {
  if (NOT_A_UNIT.test(raw)) return null;
  const text = raw.toLowerCase().replace(/\([^)]*\)/g, "").split(",")[0]!.replace(/\bnfs\b/g, "").replace(/\s+/g, " ").trim();
  if (!text || text.length > 24 || NOT_A_UNIT.test(text)) return null;
  for (const [pattern, name] of UNIT_NAMES) if (pattern.test(text)) return text.replace(pattern, name);
  return text;
}

/** How clearly a size says how much food it is. Lower comes first. */
const RANK = ["serving", "piece", "slice", "medium", "cup", "fl oz", "can", "bottle", "bar", "tablespoon", "small", "large", "oz"];
const rank = (unit: string) => (RANK.indexOf(unit) + 1 || 9.5);

function tidyPortions(found: [string, number][], drink: boolean): [string, number][] {
  const units = new Map<string, number>();
  for (const [unit, grams] of found) if (grams > 0 && grams < 3000 && !units.has(unit)) units.set(unit, round(grams));
  if (!drink && !units.has("oz")) units.set("oz", 28.3);
  const best = [...units].sort((a, b) => rank(a[0]) - rank(b[0]));
  const kept = best.slice(0, MAX_PORTIONS);
  const ounce = best.find(([unit]) => unit === "oz");
  if (ounce && !kept.includes(ounce)) kept[MAX_PORTIONS - 1] = ounce;
  return kept;
}

// ---------- United States ----------

type Survey = {
  fdcId: number;
  description: string;
  wweiaFoodCategory?: { wweiaFoodCategoryDescription: string };
  foodNutrients: { nutrient: { number: string }; amount?: number }[];
  foodPortions: { portionDescription: string; gramWeight: number }[];
};

const US_SKIP_GROUP = /^baby|formula|human milk|vegetables on a sandwich/i;
const US_SKIP_NAME = /^topping from|as ingredient|^milk, human|\bbaby food\b|for use (in|on|with)|industrial|from school|school lunch/i;
const DRINKS = /\b(milk|juice|drink|tea|coffee|soft drink|water|beer|wine|cocktail|liquor|smoothie|beverage)/i;

function unitedStates(path: string): CountryRow[] {
  const { SurveyFoods } = JSON.parse(readFileSync(path, "utf8")) as { SurveyFoods: Survey[] };
  return SurveyFoods.flatMap((food): CountryRow[] => {
    const group = food.wweiaFoodCategory?.wweiaFoodCategoryDescription ?? "";
    if (US_SKIP_GROUP.test(group) || US_SKIP_NAME.test(food.description)) return [];
    const amount = (number: string) =>
      food.foodNutrients.find((row) => row.nutrient.number === number)?.amount ?? 0;
    const portions = food.foodPortions.flatMap((row): [string, number][] => {
      if (row.portionDescription === "Quantity not specified") return [["serving", row.gramWeight]];
      const one = /^1 (.+)$/.exec(row.portionDescription);
      const unit = one && unitName(one[1]!);
      return unit ? [[unit, row.gramWeight]] : [];
    });
    return [[
      String(food.fdcId), cleanName(food.description), [],
      round(amount("208"), 0), round(amount("203")), round(amount("205")), round(amount("204")), round(amount("291")),
      tidyPortions(portions, DRINKS.test(group)),
    ]];
  });
}

// ---------- Canada ----------

type Csv = Record<string, string | number | undefined>;

function readCsv(dir: string, name: string): Csv[] {
  const book = XLSX.read(readFileSync(`${dir}/${name}.csv`, "utf8").replace(/^\uFEFF/, ""), { type: "string", raw: true });
  return XLSX.utils.sheet_to_json<Csv>(book.Sheets[book.SheetNames[0]!]!, { raw: true });
}

/** Foods copied from the US tables are already in the US list, which Canada gets too. */
const COPIED_FROM_US = "0";
const CA_SKIP_GROUP = new Set(["3"]);
const CA_SKIP_NAME = /\b(uncooked|unprepared|dry mix|infant|institutional|dehydrated|toddler|powder, dry)\b|\braw\b(?=.*\b(beef|pork|veal|lamb|chicken|turkey|bison|deer|moose|caribou)\b)|\b(beef|pork|veal|lamb|chicken|turkey|bison|deer|moose|caribou)\b.*\braw\b/i;
const METRIC: Record<string, string> = { "250 ml": "cup", "15 ml": "tablespoon", "5 ml": "teaspoon", "355 ml": "can" };

function canada(dir: string): CountryRow[] {
  const nutrients = new Map<string, Map<string, number>>();
  for (const row of readCsv(dir, "Nutrient_Amount")) {
    const code = String(row.Nutrient_Code);
    if (!["208", "203", "204", "205", "291"].includes(code)) continue;
    const food = String(row.Food_Code);
    if (!nutrients.has(food)) nutrients.set(food, new Map());
    nutrients.get(food)!.set(code, Number(row.Nutrient_Amount));
  }
  const measures = new Map(readCsv(dir, "Measure_Name").map((row) => [String(row.Measure_Code), String(row.Measure_Description_and_Unit_EN)]));
  const portions = new Map<string, [string, number][]>();
  for (const row of readCsv(dir, "Measure_Weight_Conversion")) {
    if (String(row.Measure_Type_Code) !== "6") continue;
    const text = (measures.get(String(row.Measure_Code)) ?? "").toLowerCase();
    const ml = /^(\d+) ml\b/.exec(text);
    const unit = ml ? METRIC[ml[0]] : /^1 /.test(text) ? unitName(text.slice(2)) : null;
    if (!unit) continue;
    const food = String(row.Food_Code);
    portions.set(food, [...(portions.get(food) ?? []), [unit, Number(row.Measure_Weight_Conversion)]]);
  }
  return readCsv(dir, "Food_Name").flatMap((row): CountryRow[] => {
    const name = String(row.Food_Description_EN ?? "");
    if (String(row.Food_Source_Code) === COPIED_FROM_US) return [];
    if (CA_SKIP_GROUP.has(String(row.CNF_Food_Group_Code)) || CA_SKIP_NAME.test(name)) return [];
    const code = String(row.Food_Code);
    const has = nutrients.get(code);
    if (!has?.has("208")) return [];
    const amount = (number: string) => round(has.get(number) ?? 0);
    return [[
      code, cleanName(name), [], round(has.get("208")!, 0), amount("203"), amount("205"), amount("204"), amount("291"),
      tidyPortions(portions.get(code) ?? [], String(row.CNF_Food_Group_Code) === "14"),
    ]];
  });
}

// ---------- write ----------

function finish(rows: CountryRow[], country: "US" | "CA") {
  const names = new Set<string>();
  const kept: CountryRow[] = [];
  let odd = 0;
  for (const row of rows) {
    const key = row[1].toLowerCase();
    if (names.has(key)) continue;
    if (!adds(row) && !/alcohol|beer|wine|liquor|cocktail|vodka|rum|whiskey|gin|brandy|margarita|martini|sugar free|dietetic|diet|sweetener|bran|fiber|tea|coffee|spice|vinegar|mushroom|liqueur|ale|cooler|cider|sake|daiquiri|sangria|mimosa|mojito|cosmopolitan|sangria|seltzer|champagne|toddy|collins|sour|tonic|screwdriver|bloody|eggnog|shot|highball|fizz|russian|long island|mai tai|pina colada|singapore|julep|manhattan|old fashioned|gimlet|sidecar|stinger|tom and jerry|zombie|cape cod|alexander|cordial|schnapps|bourbon|scotch|tequila/i.test(row[1])) {
      odd += 1;
      console.log(`left out ${row[1]}: ${row.slice(3, 7).join(" ")}`);
      continue;
    }
    names.add(key);
    kept.push(row);
  }
  for (const [name, aliases] of Object.entries(NORTH_AMERICA_ALIASES[country])) {
    const row = kept.find((food) => food[1] === name);
    if (!row) throw new Error(`No ${country} food called "${name}"`);
    row[2] = aliases;
  }
  const json = `${JSON.stringify(kept)}\n`;
  writeFileSync(`${OUT_DIR}/foods-${country.toLowerCase()}.json`, json);
  console.log(`${country}: ${kept.length} foods of ${rows.length}, ${odd} left out for odd numbers`);
  return createHash("sha1").update(json).digest("hex").slice(0, 12);
}

const versions = {
  us: finish(unitedStates(argValue("--fndds")), "US"),
  ca: finish(canada(argValue("--cnf")), "CA"),
};
// Phones compare these with what they last stored (see catalog.ts).
writeFileSync(`${OUT_DIR}/country-versions.json`, `${JSON.stringify(versions)}\n`);
