/**
 * Core Nigerian dishes as recipes. Every ingredient is a catalogue source_ref.
 * Per-100 g macros are computed from ingredient nutrients × grams / cooked yield.
 * Oil is an explicit ingredient (normal amount); light/heavy toggles come in M7.
 *
 * Batch sizes are kitchen-scale; cooked_yield_g includes absorbed water / cooking loss.
 */

export type RecipeIngredientSpec = {
  /** Source ref of any catalogue food: WAFCT, CoFID, or another dish. */
  ref: string;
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
  /** "estimate" when a stand-in replaces a missing ingredient. Default "recipe". */
  confidence?: "recipe" | "estimate";
  ingredients: RecipeIngredientSpec[];
};

export const NIGERIAN_RECIPES: RecipeSpec[] = [
  {
    sourceRef: "recipe:jollof",
    name: "Jollof rice",
    aliases: ["jollof", "party jollof", "nigerian jollof", "jellof rice", "jolof rice", "smoky jollof"],
    // 250 g raw rice absorbs water → ~650 g cooked rice + sauce solids
    cookedYieldG: 780,
    ingredients: [
      { ref: "01_037", grams: 250, role: "base" }, // white rice, raw
      { ref: "04_066", grams: 60 }, // tomato paste
      { ref: "04_021", grams: 120 }, // tomato
      { ref: "04_018", grams: 80 }, // onion
      { ref: "04_046", grams: 25 }, // chilli
      { ref: "11_004", grams: 40, role: "oil" }, // red palm oil (normal)
    ],
  },
  {
    sourceRef: "recipe:fried-rice",
    name: "Fried rice",
    aliases: ["nigerian fried rice", "fried rice"],
    cookedYieldG: 700,
    ingredients: [
      { ref: "01_038", grams: 450, role: "base" }, // boiled white rice
      { ref: "04_018", grams: 60 },
      { ref: "04_049", grams: 40 }, // green sweet pepper (closest veg)
      { ref: "11_003", grams: 35, role: "oil" }, // groundnut oil (normal)
    ],
  },
  {
    sourceRef: "recipe:egusi",
    name: "Egusi soup",
    aliases: ["egusi", "soup", "egusi soup", "melon seed soup", "ofe egusi", "miyan agushi", "egwusi soup"],
    cookedYieldG: 900,
    ingredients: [
      { ref: "06_013", grams: 120, role: "base" }, // egusi / melon seed
      { ref: "04_057", grams: 150 }, // spinach / efo
      { ref: "04_018", grams: 60 },
      { ref: "04_021", grams: 80 },
      { ref: "09_057", grams: 20 }, // crayfish
      { ref: "11_004", grams: 50, role: "oil" },
    ],
  },
  {
    sourceRef: "recipe:efo-riro",
    name: "Efo riro",
    aliases: ["efo riro", "eforiro", "spinach stew", "efo riro soup"],
    cookedYieldG: 850,
    ingredients: [
      { ref: "04_057", grams: 300, role: "base" }, // spinach
      { ref: "04_053", grams: 100 }, // ugu / pumpkin leaf
      { ref: "04_066", grams: 40 },
      { ref: "04_018", grams: 70 },
      { ref: "04_046", grams: 30 },
      { ref: "09_057", grams: 15 },
      { ref: "11_004", grams: 45, role: "oil" },
    ],
  },
  {
    sourceRef: "recipe:stew",
    // Nigerians call this just "stew". Oil sits between the published figures
    // for vegetable oil stew (83 kcal) and restaurant-style stew (196 kcal).
    name: "Nigerian stew",
    aliases: ["stew", "tomato stew", "red stew", "obe ata", "obe", "plain stew", "ofe nni", "pepper and tomato stew"],
    cookedYieldG: 700,
    ingredients: [
      { ref: "04_021", grams: 400, role: "base" }, // tomato
      { ref: "04_047", grams: 150 }, // tatashe
      { ref: "04_046", grams: 20 }, // rodo
      { ref: "04_018", grams: 120 }, // onion
      { ref: "04_066", grams: 70 }, // tomato paste
      { ref: "11_010", grams: 80, role: "oil" }, // vegetable oil
    ],
  },
  // Reconstituted swallows (flour/gari + water absorbed into yield)
  {
    sourceRef: "recipe:eba",
    name: "Eba",
    aliases: ["eba", "garri eba", "gari swallow", "garri swallow", "yellow eba", "utara garri", "teba"],
    cookedYieldG: 400,
    ingredients: [{ ref: "02_039", grams: 120, role: "base" }],
  },
  {
    sourceRef: "recipe:moi-moi",
    name: "Moi moi",
    aliases: ["moi moi", "moin moin", "moimoi", "bean pudding", "moyi moyi", "alele", "olele"],
    cookedYieldG: 600,
    ingredients: [
      { ref: "03_004", grams: 200, role: "base" }, // dry cowpea
      { ref: "04_018", grams: 40 },
      { ref: "04_046", grams: 15 },
      { ref: "11_003", grams: 20, role: "oil" },
    ],
  },
  {
    sourceRef: "recipe:akara",
    name: "Akara",
    aliases: ["akara", "bean cake", "kosai", "beans cake", "akara balls", "acaraje"],
    cookedYieldG: 350,
    ingredients: [
      { ref: "03_004", grams: 200, role: "base" },
      { ref: "04_018", grams: 30 },
      { ref: "04_046", grams: 10 },
      // Oil absorbed while frying — counted explicitly
      { ref: "11_003", grams: 40, role: "oil" },
    ],
  },
];
