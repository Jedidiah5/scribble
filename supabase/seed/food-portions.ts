/**
 * Default shared portions (calibrated = false). Grams are starting guesses
 * users recalibrate by weighing — never treated as lab truth.
 */

export type PortionSpec = {
  unitName: string;
  grams: number;
};

/** Applied to every seeded Nigerian food / recipe unless overridden. */
export const DEFAULT_PORTIONS: PortionSpec[] = [
  { unitName: "serving", grams: 200 },
  { unitName: "cup", grams: 150 },
];

/** Extra / override portions keyed by foods.source_ref (wafct or recipe:…). */
export const PORTIONS_BY_SOURCE_REF: Record<string, PortionSpec[]> = {
  // Garri / eba
  "02_039": [
    { unitName: "wrap", grams: 50 },
    { unitName: "cooking spoon", grams: 20 },
    { unitName: "derica", grams: 300 },
    { unitName: "cup", grams: 120 },
  ],
  "recipe:eba": [
    { unitName: "wrap", grams: 250 },
    { unitName: "ball", grams: 120 },
    { unitName: "serving", grams: 300 },
  ],

  // Amala / yam flour
  "02_036": [
    { unitName: "wrap", grams: 50 },
    { unitName: "cooking spoon", grams: 20 },
    { unitName: "cup", grams: 100 },
  ],

  // Pounded yam / iyan
  "02_035": [
    { unitName: "wrap", grams: 300 },
    { unitName: "ball", grams: 150 },
    { unitName: "serving", grams: 350 },
  ],

  // Fufu
  "02_040": [
    { unitName: "wrap", grams: 50 },
    { unitName: "ball", grams: 120 },
    { unitName: "cooking spoon", grams: 20 },
  ],
  "02_041": [
    { unitName: "wrap", grams: 250 },
    { unitName: "ball", grams: 120 },
  ],

  // Dodo / plantain
  "02_084": [
    { unitName: "piece", grams: 40 },
    { unitName: "serving", grams: 120 },
  ],
  "02_042": [
    { unitName: "piece", grams: 100 },
    { unitName: "serving", grams: 200 },
  ],

  // Rice
  "01_038": [
    { unitName: "cup", grams: 160 },
    { unitName: "serving spoon", grams: 50 },
    { unitName: "serving", grams: 200 },
  ],
  "01_037": [
    { unitName: "cup", grams: 180 },
    { unitName: "derica", grams: 400 },
  ],
  "01_035": [
    { unitName: "cup", grams: 160 },
    { unitName: "serving", grams: 200 },
  ],

  // Beans
  "03_004": [
    { unitName: "cup", grams: 180 },
    { unitName: "derica", grams: 400 },
  ],
  "03_007": [
    { unitName: "cup", grams: 160 },
    { unitName: "serving spoon", grams: 50 },
    { unitName: "serving", grams: 200 },
  ],

  // Egusi seeds
  "06_013": [
    { unitName: "cooking spoon", grams: 15 },
    { unitName: "cup", grams: 120 },
  ],

  // Okra
  "04_017": [
    { unitName: "piece", grams: 20 },
    { unitName: "cup", grams: 100 },
  ],

  // Oils
  "11_004": [
    { unitName: "cooking spoon", grams: 10 },
    { unitName: "serving spoon", grams: 15 },
    { unitName: "tablespoon", grams: 14 },
  ],
  "11_003": [
    { unitName: "cooking spoon", grams: 10 },
    { unitName: "serving spoon", grams: 15 },
    { unitName: "tablespoon", grams: 14 },
  ],

  // Indomie
  "01_077": [{ unitName: "pack", grams: 70 }],
  "01_103": [
    { unitName: "pack", grams: 200 },
    { unitName: "serving", grams: 200 },
  ],

  // Recipes
  "recipe:jollof": [
    { unitName: "serving spoon", grams: 50 },
    { unitName: "cup", grams: 160 },
    { unitName: "serving", grams: 250 },
    { unitName: "plate", grams: 350 },
  ],
  "recipe:fried-rice": [
    { unitName: "serving spoon", grams: 50 },
    { unitName: "cup", grams: 160 },
    { unitName: "serving", grams: 250 },
    { unitName: "plate", grams: 350 },
  ],
  "recipe:egusi": [
    { unitName: "cooking spoon", grams: 30 },
    { unitName: "serving spoon", grams: 50 },
    { unitName: "cup", grams: 200 },
    { unitName: "serving", grams: 250 },
  ],
  "recipe:efo-riro": [
    { unitName: "cooking spoon", grams: 30 },
    { unitName: "serving spoon", grams: 50 },
    { unitName: "serving", grams: 200 },
  ],
  "recipe:stew": [
    { unitName: "cooking spoon", grams: 25 },
    { unitName: "serving spoon", grams: 40 },
    { unitName: "serving", grams: 100 },
  ],
  "recipe:moi-moi": [
    { unitName: "wrap", grams: 150 },
    { unitName: "piece", grams: 120 },
    { unitName: "serving", grams: 200 },
  ],
  "recipe:akara": [
    { unitName: "ball", grams: 40 },
    { unitName: "piece", grams: 40 },
    { unitName: "serving", grams: 120 },
  ],
};

/** All source_refs that should receive portions (alias seeds + recipes). */
export function portionSourceRefs(
  aliasRefs: string[],
  recipeRefs: string[],
): string[] {
  return [...new Set([...aliasRefs, ...recipeRefs])];
}
