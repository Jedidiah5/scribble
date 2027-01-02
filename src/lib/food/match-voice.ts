import { everydayFood, ROUGH_UNITS, wordKey } from "./everyday-foods";
import type { VoiceQuantity, VoiceSegment } from "./parse-voice";
import type { FoodPortion, FoodSummary } from "./types";

export type VoiceAmount = {
  grams: number;
  portionLabel: string;
  /** True when the weight is a typical size, not something the user or the data gave. */
  estimated: boolean;
};

export type VoiceLookups = {
  search: (query: string, limit: number) => Promise<FoodSummary[]>;
  portions: (foodId: string) => Promise<FoodPortion[]>;
  /** Regions whose foods win over the British everyday names. */
  home?: string[];
};

const SHARED_SOURCES = new Set(["wafct", "cofid", "recipe", "usda", "off"]);
/** Whole meals, which nobody eats 100 g of. */
const MEAL = /\b(curry|stew|soup|casserole|chilli|biryani|chow mein|hotpot|risotto|pie)\b/;
const NOT_READY = /\b(dried|dry|powder|weighed with|flour|leaves|unripe|paste)\b/;

/** Lower is better. Shorter, ready-to-eat foods that start with the word win. */
function distance(food: FoodSummary, spoken: string): number {
  const want = wordKey(spoken);
  const names = [food.name, ...food.aliases].map(wordKey);
  if (names.includes(want)) return 0;
  const words = want.split(" ");
  const have = new Set(names.flatMap((name) => name.split(" ")));
  const missing = words.filter((word) => !have.has(word)).length;
  const name = food.name.toLowerCase();
  const first = wordKey(name.split(/[,(]/)[0] ?? "");
  let score = 10 + missing * 100;
  if (first !== want && !want.startsWith(first)) {
    // "beef stew" is not "corned beef stew".
    score += 15 + first.split(" ").filter((word) => !words.includes(word)).length * 2;
  }
  if (NOT_READY.test(name) && !NOT_READY.test(spoken)) score += 30;
  if (/\braw\b/.test(name) && !/\braw\b/.test(spoken)) score += 8;
  return score + name.length / 20;
}

async function findNear(word: string, lookups: VoiceLookups): Promise<FoodSummary[]> {
  const everyday = everydayFood(word);
  const rows = await lookups.search(everyday?.food ?? word, 25);
  const usual = everyday && rows.find((food) => food.name === everyday.food);
  if (usual) return [usual];
  return rows.sort((a, b) => distance(a, word) - distance(b, word)).slice(0, 3);
}

export async function findVoiceFoods(
  spoken: string,
  lookups: VoiceLookups,
): Promise<{ food: FoodSummary | null; suggestions: FoodSummary[] }> {
  const everyday = everydayFood(spoken);
  const queries = [...new Set([spoken, wordKey(spoken), ...(everyday ? [everyday.food] : [])])];
  const found = new Map<string, FoodSummary>();
  for (const query of queries) {
    for (const food of await lookups.search(query, 25)) found.set(food.id, food);
  }
  if (found.size === 0) {
    // Nothing fits, so offer near things rather than guess: "caesar wrap" → wraps.
    const near = await Promise.all(
      wordKey(spoken)
        .split(" ")
        .filter((word) => word.length > 2 && !/\d/.test(word))
        .reverse()
        .map((word) => findNear(word, lookups)),
    );
    const options = new Map(near.flat().map((food) => [food.id, food]));
    return { food: null, suggestions: [...options.values()].slice(0, 5) };
  }
  const all = [...found.values()];
  const want = wordKey(spoken);
  // A food the user made themselves beats our guess at what they meant.
  const own = all.find((food) => !SHARED_SOURCES.has(food.source) && distance(food, spoken) === 0);
  const usual = everyday && all.find((food) => food.name === everyday.food);
  const local = all.find((food) => lookups.home?.includes(food.region) && distance(food, spoken) === 0);
  const ranked = all.sort((a, b) => distance(a, spoken) - distance(b, spoken));
  const close = ranked.filter((food) => {
    const have = wordKey([food.name, ...food.aliases].join(" ")).split(" ");
    return want.split(" ").some((word) => have.includes(word));
  });
  const food = own ?? local ?? usual ?? close[0] ?? ranked[0] ?? null;
  const suggestions = [...(food ? [food] : []), ...(close.length ? close : ranked).filter((f) => f !== food)];
  return { food, suggestions: suggestions.slice(0, 5) };
}

const tidy = (n: number) => String(Math.round(n * 100) / 100);

function label(quantity: Extract<VoiceQuantity, { kind: "portion" }>, unit: string): string {
  if (unit === "each") return `${tidy(quantity.count)} ${quantity.size ?? "medium"}`;
  const size = quantity.size ? `${quantity.size} ` : "";
  return quantity.count === 1 ? `1 ${size}${unit}` : `${tidy(quantity.count)} × ${size}${unit}`;
}

/** Always gives a weight, and says when it is only a typical size. */
export async function amountFor(
  food: FoodSummary,
  segment: VoiceSegment,
  lookups: Pick<VoiceLookups, "portions">,
): Promise<VoiceAmount> {
  const { quantity } = segment;
  if (quantity.kind === "grams") {
    return { grams: quantity.grams, portionLabel: `${quantity.grams} g`, estimated: false };
  }
  const everyday = everydayFood(segment.foodQuery);
  const portions = await lookups.portions(food.id);
  const known = (unit: string) => portions.find((p) => p.unit_name.toLowerCase() === unit)?.grams;

  if (quantity.kind === "unknown") {
    for (const unit of ["serving", "platter"]) {
      const own = known(unit);
      if (own) return { grams: own, portionLabel: `1 ${unit}`, estimated: true };
    }
    if (everyday) return { grams: everyday.serving, portionLabel: "1 serving", estimated: true };
    if (MEAL.test(food.name.toLowerCase())) {
      return { grams: 300, portionLabel: "1 serving", estimated: true };
    }
    return { grams: 100, portionLabel: "100 g", estimated: true };
  }

  const scale = quantity.count * (quantity.size === "large" ? 1.25 : quantity.size === "small" ? 0.75 : 1);
  const total = (grams: number) => Math.max(1, Math.round(grams * scale));
  const measured = known(quantity.unit) ?? (quantity.unit === "each" ? (known("piece") ?? known("platter")) : undefined);
  if (measured) {
    return {
      grams: total(measured),
      portionLabel: label(quantity, quantity.unit),
      estimated: Boolean(quantity.size),
    };
  }
  const typical = everyday?.units[quantity.unit];
  if (typical) {
    return { grams: total(typical), portionLabel: label(quantity, quantity.unit), estimated: true };
  }
  // No such unit for this food ("a wrap of egusi"): use its serving size.
  const serving = known("serving") ?? known("platter") ?? everyday?.serving;
  const small = /spoon|splash|handful|slice|scoop|rasher/.test(quantity.unit);
  if (serving && !small) {
    return { grams: total(serving), portionLabel: label(quantity, "serving"), estimated: true };
  }
  return {
    grams: total(ROUGH_UNITS[quantity.unit] ?? 100),
    portionLabel: label(quantity, quantity.unit),
    estimated: true,
  };
}
