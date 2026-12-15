import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  computeRecipePer100,
  isOilIngredient,
  OIL_MULTIPLIER,
  recipeMacrosSane,
} from "./recipe";

const oil = {
  id: "oil",
  name: "Palm oil",
  kcal_per_100g: 900,
  protein_per_100g: 0,
  carbs_per_100g: 0,
  fat_per_100g: 100,
  fibre_per_100g: 0,
};

const rice = {
  id: "rice",
  name: "Rice",
  kcal_per_100g: 130,
  protein_per_100g: 2.5,
  carbs_per_100g: 28,
  fat_per_100g: 0.3,
  fibre_per_100g: 0.4,
};

describe("computeRecipePer100 oil levels", () => {
  it("scales oil for light/heavy vs normal", () => {
    const ingredients = [
      { food: rice, grams: 400, role: "base" as const },
      { food: oil, grams: 40, role: "oil" as const },
    ];
    const normal = computeRecipePer100(ingredients, 500, "normal");
    const light = computeRecipePer100(ingredients, 500, "light");
    const heavy = computeRecipePer100(ingredients, 500, "heavy");

    assert.ok(light.kcal_per_100g < normal.kcal_per_100g);
    assert.ok(heavy.kcal_per_100g > normal.kcal_per_100g);
    assert.equal(OIL_MULTIPLIER.light, 0.5);
    assert.equal(OIL_MULTIPLIER.heavy, 1.5);
    assert.ok(recipeMacrosSane(normal));
  });

  it("detects oil by macros", () => {
    assert.equal(
      isOilIngredient({ food: oil, grams: 10, role: null }),
      true,
    );
    assert.equal(
      isOilIngredient({ food: rice, grams: 10, role: null }),
      false,
    );
  });
});
