/**
 * Packaged foods and a few cooked ones that WAFCT and CoFID do not list.
 * Values are per 100 g (drinks: per 100 ml), copied from the page in `from`.
 */

import type { PortionSpec } from "./food-portions";

export type PackagedFood = {
  sourceRef: string;
  name: string;
  aliases: string[];
  confidence: "label" | "estimate";
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  portions: PortionSpec[];
  /** Where the numbers were read, 30 Dec 2026. */
  from: string;
};

export const PACKAGED_FOODS: PackagedFood[] = [
  {
    sourceRef: "label:indomie-dry",
    name: "Indomie noodles, dry pack",
    aliases: ["indomie pack", "indomie packet", "uncooked indomie", "indomie carton"],
    confidence: "label",
    kcal: 444, protein: 9.5, carbs: 67, fat: 14, fibre: 0,
    portions: [{ unitName: "pack", grams: 70 }],
    from: "https://www.ocado.com/products/indomie-chicken-noodles/689084011",
  },
  {
    sourceRef: "label:golden-morn",
    name: "Golden Morn",
    aliases: ["golden morn", "goldenmorn", "golden morn cereal", "golden mourn"],
    confidence: "label",
    kcal: 373, protein: 13, carbs: 65.5, fat: 6.6, fibre: 7.2,
    portions: [{ unitName: "serving", grams: 50 }, { unitName: "sachet", grams: 50 }, { unitName: "cup", grams: 100 }],
    from: "https://world.openfoodfacts.org/product/6151100037312",
  },
  {
    // The pack only gives a made-up drink (20 g Milo, 30 ml skimmed milk):
    // 94 kcal. The milk was taken off (CoFID skimmed milk) and the rest ÷ 20 g.
    sourceRef: "label:milo",
    name: "Milo powder",
    aliases: ["milo", "nestle milo", "milo tin", "milo sachet"],
    confidence: "label",
    kcal: 418, protein: 11.2, carbs: 67.5, fat: 10.7, fibre: 3.5,
    portions: [{ unitName: "tablespoon", grams: 10 }, { unitName: "sachet", grams: 20 }],
    from: "https://sainsburys.co.uk/groceries/product/milo-instant-malt-chocolate-drinking-powder-tin-ghanaian-400g",
  },
  {
    sourceRef: "label:malt-drink",
    name: "Malt drink",
    aliases: ["malt", "supermalt", "maltina", "amstel malta", "malta guinness", "malta", "grand malt", "hi malt", "dubic malt", "vitamalt", "beta malt"],
    confidence: "label",
    kcal: 62, protein: 0.5, carbs: 15, fat: 0, fibre: 0,
    portions: [{ unitName: "bottle", grams: 330 }, { unitName: "can", grams: 330 }],
    from: "https://groceries.morrisons.com/products/supermalt-original/110048021",
  },
  {
    // Middle of the published range over beef, chicken, goat and mutton kilishi.
    sourceRef: "study:kilishi",
    name: "Kilishi",
    aliases: ["kilishi", "beef jerky nigerian", "kilishi beef", "killishi"],
    confidence: "estimate",
    kcal: 452, protein: 22.3, carbs: 41.7, fat: 21.8, fibre: 0,
    portions: [{ unitName: "piece", grams: 15 }, { unitName: "serving", grams: 40 }],
    from: "https://fjs.fudutsinma.org.ng/index.php/fjs/article/view/904",
  },
  {
    // Skin has no starch, so the study's "carbohydrate by difference" (the part
    // it did not measure) is counted as collagen protein. Energy is the same.
    sourceRef: "study:ponmo",
    name: "Ponmo (cow skin)",
    aliases: ["ponmo", "kpomo", "pomo", "kanda", "cow skin", "ponmo ijebu", "peppered ponmo", "canda"],
    confidence: "estimate",
    kcal: 134, protein: 32.4, carbs: 0, fat: 0.5, fibre: 0,
    portions: [{ unitName: "piece", grams: 35 }, { unitName: "serving", grams: 70 }],
    from: "https://www.ajol.info/index.php/naj/article/view/294722/277337",
  },
];
