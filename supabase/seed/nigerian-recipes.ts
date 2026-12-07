/**
 * Core Nigerian dishes as recipes. Every ingredient is a WAFCT source_ref.
 * Per-100 g macros are computed from ingredient nutrients × grams / cooked yield.
 * Oil is an explicit ingredient (normal amount); light/heavy toggles come in M7.
 *
 * Batch sizes are kitchen-scale; cooked_yield_g includes absorbed water / cooking loss.
 */

export type RecipeIngredientSpec = {
  wafctRef: string;
  grams: number;
  /** Marks the adjustable oil line for later light/normal/heavy UI */
  role?: "oil" | "base" | "other";
};

export type RecipeSpec = {
  /** Stable upsert key → foods.source_ref */
  sourceRef: string;
  name: string;
  aliases: string[];
  cookedYieldG: number;
  ingredients: RecipeIngredientSpec[];
};

export const NIGERIAN_RECIPES: RecipeSpec[] = [
  {
    sourceRef: "recipe:jollof",
    name: "Jollof rice",
    aliases: ["jollof", "party jollof", "nigerian jollof"],
    // 250 g raw rice absorbs water → ~650 g cooked rice + sauce solids
    cookedYieldG: 780,
    ingredients: [
      { wafctRef: "01_037", grams: 250, role: "base" }, // white rice, raw
      { wafctRef: "04_066", grams: 60 }, // tomato paste
      { wafctRef: "04_021", grams: 120 }, // tomato
      { wafctRef: "04_018", grams: 80 }, // onion
      { wafctRef: "04_046", grams: 25 }, // chilli
      { wafctRef: "11_004", grams: 40, role: "oil" }, // red palm oil (normal)
    ],
  },
  {
    sourceRef: "recipe:fried-rice",
    name: "Fried rice",
    aliases: ["nigerian fried rice", "fried rice"],
    cookedYieldG: 700,
    ingredients: [
      { wafctRef: "01_038", grams: 450, role: "base" }, // boiled white rice
      { wafctRef: "04_018", grams: 60 },
      { wafctRef: "04_049", grams: 40 }, // green sweet pepper (closest veg)
      { wafctRef: "11_003", grams: 35, role: "oil" }, // groundnut oil (normal)
    ],
  },
  {
    sourceRef: "recipe:egusi",
    name: "Egusi soup",
    aliases: ["egusi", "egusi soup", "melon seed soup"],
    cookedYieldG: 900,
    ingredients: [
      { wafctRef: "06_013", grams: 120, role: "base" }, // egusi / melon seed
      { wafctRef: "04_057", grams: 150 }, // spinach / efo
      { wafctRef: "04_018", grams: 60 },
      { wafctRef: "04_021", grams: 80 },
      { wafctRef: "09_057", grams: 20 }, // crayfish
      { wafctRef: "11_004", grams: 50, role: "oil" },
    ],
  },
  {
    sourceRef: "recipe:efo-riro",
    name: "Efo riro",
    aliases: ["efo riro", "eforiro", "spinach stew"],
    cookedYieldG: 850,
    ingredients: [
      { wafctRef: "04_057", grams: 300, role: "base" }, // spinach
      { wafctRef: "04_053", grams: 100 }, // ugu / pumpkin leaf
      { wafctRef: "04_066", grams: 40 },
      { wafctRef: "04_018", grams: 70 },
      { wafctRef: "04_046", grams: 30 },
      { wafctRef: "09_057", grams: 15 },
      { wafctRef: "11_004", grams: 45, role: "oil" },
    ],
  },
  {
    sourceRef: "recipe:stew",
    name: "Tomato stew",
    aliases: ["stew", "nigerian stew", "red stew", "obe ata"],
    cookedYieldG: 700,
    ingredients: [
      { wafctRef: "04_021", grams: 250, role: "base" },
      { wafctRef: "04_066", grams: 80 },
      { wafctRef: "04_018", grams: 100 },
      { wafctRef: "04_046", grams: 40 },
      { wafctRef: "11_004", grams: 50, role: "oil" },
    ],
  },
  // Reconstituted swallows (flour/gari + water absorbed into yield)
  {
    sourceRef: "recipe:eba",
    name: "Eba",
    aliases: ["eba", "garri eba", "gari swallow"],
    cookedYieldG: 400,
    ingredients: [{ wafctRef: "02_039", grams: 120, role: "base" }],
  },
  {
    sourceRef: "recipe:moi-moi",
    name: "Moi moi",
    aliases: ["moi moi", "moin moin", "moimoi", "bean pudding"],
    cookedYieldG: 600,
    ingredients: [
      { wafctRef: "03_004", grams: 200, role: "base" }, // dry cowpea
      { wafctRef: "04_018", grams: 40 },
      { wafctRef: "04_046", grams: 15 },
      { wafctRef: "11_003", grams: 20, role: "oil" },
    ],
  },
  {
    sourceRef: "recipe:akara",
    name: "Akara",
    aliases: ["akara", "bean cake", "kosai"],
    cookedYieldG: 350,
    ingredients: [
      { wafctRef: "03_004", grams: 200, role: "base" },
      { wafctRef: "04_018", grams: 30 },
      { wafctRef: "04_046", grams: 10 },
      // Oil absorbed while frying — counted explicitly
      { wafctRef: "11_003", grams: 40, role: "oil" },
    ],
  },
];
