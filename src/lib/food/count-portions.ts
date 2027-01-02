/**
 * How people count a food: slices of bread, biscuits, a can. The weight of one
 * comes from the pack when it says, otherwise from a typical UK size.
 */

export type CountPortion = {
  unit: string;
  grams: number;
  from: "pack" | "typical";
};

type Rule = [words: string, unit: string, grams: number];

/** The pack says two are 20 g, half the size of most cookies. */
const MARYLAND_G = 10;

/** Names are matched on whole words, and the last match in the name wins. */
const RULES: Rule[] = [
  // Bread and bakery
  ["bread loaf toastie sourdough bloomer toast", "slice", 40],
  ["crumpet", "crumpet", 50],
  ["bagel", "bagel", 90],
  ["roll bap bun", "roll", 55],
  ["wrap tortilla", "wrap", 60],
  ["pitta pita", "pitta", 60],
  ["naan", "naan", 130],
  ["croissant", "croissant", 60],
  ["muffin", "muffin", 70],
  ["pancake", "pancake", 45],
  ["waffle", "waffle", 45],
  ["scone", "scone", 60],
  ["brioche", "brioche", 35],
  ["doughnut donut", "doughnut", 65],
  ["cake sponge", "slice", 60],
  ["pizza", "slice", 70],
  // Biscuits and snacks
  ["biscuit digestive bourbon shortbread custard-cream hobnob rich-tea oreo", "biscuit", 14],
  ["cookie", "cookie", 20],
  ["maryland-double maryland-choc maryland-chocolate maryland-cookie", "cookie", MARYLAND_G],
  ["cracker cream-cracker ryvita crispbread", "cracker", 9],
  ["rice-cake corn-cake", "rice cake", 9],
  ["oatcake", "oatcake", 10],
  ["brownie flapjack", "piece", 50],
  ["crisp", "bag", 25],
  ["cereal-bar protein-bar granola-bar", "bar", 45],
  ["chocolate-bar", "bar", 45],
  // Eggs, meat and fish
  ["egg", "egg", 50],
  ["sausage", "sausage", 50],
  ["bacon rasher", "rasher", 25],
  ["burger beefburger", "burger", 100],
  ["nugget", "nugget", 18],
  ["fish-finger", "fish finger", 28],
  ["meatball", "meatball", 25],
  ["ham salami", "slice", 20],
  ["sausage-roll", "sausage roll", 60],
  ["samosa", "samosa", 60],
  ["spring-roll", "spring roll", 50],
  // Cereal
  ["weetabix wheat-biscuit", "biscuit", 19],
  ["cornflake muesli granola cereal", "bowl", 40],
  // Spooned
  ["sugar", "teaspoon", 4],
  ["honey jam marmalade", "teaspoon", 7],
  ["peanut-butter nutella chocolate-spread hazelnut-spread", "tablespoon", 15],
  ["butter margarine", "teaspoon", 5],
  ["mayonnaise mayo ketchup", "tablespoon", 15],
  ["oil", "tablespoon", 14],
  // Drinks and pots
  ["cola coke pepsi fanta sprite soda lemonade", "can", 330],
  ["milk juice", "glass", 200],
  ["yogurt yoghurt", "pot", 125],
  // Fruit
  ["banana", "banana", 100],
  ["apple", "apple", 130],
  ["orange", "orange", 140],
];

/** A word that turns the food into something you do not count that way. */
const NOT_COUNTED =
  /\b(flour|dough|mix|crumbs?|breadcrumbs|sauce|seasoning|powder|flavou?r(ed)?|fried rice|noodles?|soup|salad|stuffing|vinegar|extract|syrup|substitute|sandwich|beans|peel|curry|stew|pie|pudding)\b/;

const words = (text: string) => ` ${text.toLowerCase().replace(/[^a-z]+/g, " ").trim()} `;

/** One countable unit guessed from the name, or null when grams make more sense. */
export function typicalPortion(name: string): CountPortion | null {
  // Lab names put the food first and the details after: "Bread, white, sliced".
  const head = words(name.split(/[,(]/)[0] ?? name);
  if (NOT_COUNTED.test(head)) return null;
  let best: { end: number; size: number; rule: Rule } | null = null;
  for (const rule of RULES) {
    for (const entry of rule[0].split(" ")) {
      const phrase = entry.replaceAll("-", " ");
      for (const form of [phrase, `${phrase}s`, `${phrase}es`]) {
        const at = head.lastIndexOf(` ${form} `);
        if (at < 0) continue;
        const end = at + form.length;
        if (!best || end > best.end || (end === best.end && form.length > best.size)) {
          best = { end, size: form.length, rule };
        }
      }
    }
  }
  if (best?.rule[1] === "cookie" && head.startsWith(" maryland ")) return { unit: "cookie", grams: MARYLAND_G, from: "typical" };
  return best ? { unit: best.rule[1], grams: best.rule[2], from: "typical" } : null;
}

const UNIT_WORDS = new Set(
  [...RULES.flatMap(([, unit]) => unit), "bar", "piece", "square", "can", "bottle", "pot", "pack", "packet", "sachet", "scoop", "finger", "stick", "ball", "cup", "tub", "fillet", "patty", "cube", "sweet", "falafel", "gyoza", "dumpling", "strip", "cake", "bite", "half"],
);
const UNIT_ALIASES: Record<string, string> = {
  tbsp: "tablespoon",
  tsp: "teaspoon",
  tranche: "slice",
  packet: "pack",
};
const number = (text: string) => Number(text.replace(",", "."));

function knownUnit(text: string): string | null {
  const clean = text.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  // "chocolate chip cookies" → "cookies". Two-word units come first.
  const parts = clean.split(" ");
  for (const take of [2, 1]) {
    const tail = parts.slice(-take).join(" ");
    for (const form of [tail, tail.replace(/s$/, ""), tail.replace(/es$/, "")]) {
      const unit = UNIT_ALIASES[form] ?? form;
      if (UNIT_WORDS.has(unit)) return unit;
    }
  }
  return null;
}

/** Reads what packs print: "2 slices (80 g)", "1 biscuit 14,5g", "30 g (2 biscuits)". */
export function packPortion(
  servingSize: string | null | undefined,
  servingGrams: number | null | undefined,
): CountPortion | null {
  const text = servingSize?.trim() ?? "";
  const weight = /(\d+(?:[.,]\d+)?)\s*(g|gr|grams?|ml|cl)\b/i.exec(text);
  const total = weight
    ? number(weight[1]!) * (weight[2]!.toLowerCase() === "cl" ? 10 : 1)
    : (servingGrams ?? 0);
  if (!(total > 0)) return null;
  const rest = weight ? text.replace(weight[0], " ") : text;
  const counted = /(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)\s*x?\s*([a-zà-ÿ][a-zà-ÿ\s-]*)/i.exec(rest);
  const unit = counted ? knownUnit(counted[2]!) : null;
  if (!counted || !unit) return null;
  const [top, bottom] = counted[1]!.split("/").map((part) => number(part.trim()));
  const count = bottom ? top! / bottom : top!;
  const grams = Math.round((total / count) * 10) / 10;
  return count > 0 && grams >= 0.5 && grams <= 1000 ? { unit, grams, from: "pack" } : null;
}

/** Units where one whole pack is what you have, so its printed weight beats a typical one. */
const ONE_PACK = new Set(["can", "bag", "bar", "pot", "bottle"]);
const MAX_PACK_GRAMS = 1000;

/** Everything a pack says about counting: one biscuit, and the whole pack when it is small. */
export function packPortions(pack: {
  name: string;
  /** What kind of product it is, such as "en:chocolate-chip-cookies", widest first. */
  categories?: string[];
  servingSize?: string | null;
  servingGrams?: number | null;
  packGrams?: number | null;
}): CountPortion[] {
  const out: CountPortion[] = [];
  const one = packPortion(pack.servingSize, pack.servingGrams);
  if (one) out.push(one);
  const named = typicalPortion(pack.name);
  const kind = named ? null : portionFromCategories(pack.categories ?? []);
  const whole = pack.packGrams ?? 0;
  if (whole > 0 && whole <= MAX_PACK_GRAMS && whole !== one?.grams) {
    const typical = named ?? kind;
    const single =
      !one &&
      typical &&
      ONE_PACK.has(typical.unit) &&
      whole > typical.grams * 0.4 &&
      whole < typical.grams * 2.5;
    const unit = !single ? "pack" : typical.unit === "can" && whole >= 450 ? "bottle" : typical.unit;
    out.push({ unit, grams: whole, from: "pack" });
  }
  // The name never says "cookie", but its category does.
  if (kind && !out.some((portion) => portion.unit !== "pack")) out.unshift(kind);
  return out;
}

function portionFromCategories(categories: string[]): CountPortion | null {
  for (const tag of [...categories].reverse()) {
    // "biscuits-and-cakes" could be either.
    if (!tag.startsWith("en:") || tag.includes("-and-")) continue;
    const portion = typicalPortion(tag.slice(3));
    if (portion) return portion;
  }
  return null;
}

/** "slice" → "slices", "sandwich" → "sandwiches", "can" → "cans". */
export function plural(unit: string, count: number): string {
  if (count === 1 || (count > 0 && count < 1)) return unit;
  if (/^(fl )?oz$/.test(unit)) return unit;
  if (/(ch|sh|s|x)$/.test(unit)) return `${unit}es`;
  if (/[^aeiou]y$/.test(unit)) return `${unit.slice(0, -1)}ies`;
  return `${unit}s`;
}

export function countLabel(count: number, unit: string): string {
  return `${Math.round(count * 100) / 100} ${plural(unit, count)}`;
}

/** Turns a saved "2 slices" (or the older "2 × slice") back into a count of `unit`. */
export function countFromLabel(label: string | null, unit: string): number | null {
  const match = /^(\d+(?:\.\d+)?)\s*(?:×\s*)?(.+)$/.exec((label ?? "").split(" · ")[0]!.trim());
  if (!match) return null;
  const count = Number(match[1]);
  const said = match[2]!.toLowerCase();
  return count > 0 && (said === unit || said === plural(unit, 2)) ? count : null;
}
