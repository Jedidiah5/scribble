import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { macrosForGrams, sumMacros } from "./macros";

describe("macrosForGrams", () => {
  it("scales per-100g values", () => {
    const m = macrosForGrams(
      {
        kcal_per_100g: 200,
        protein_per_100g: 10,
        carbs_per_100g: 20,
        fat_per_100g: 5,
      },
      50,
    );
    assert.deepEqual(m, { kcal: 100, protein: 5, carbs: 10, fat: 2.5 });
  });
});

describe("sumMacros", () => {
  it("adds diary lines", () => {
    const total = sumMacros([
      { kcal: 100, protein: 5, carbs: 10, fat: 2.5 },
      { kcal: 50.5, protein: 1.2, carbs: 3.3, fat: 0.4 },
    ]);
    assert.equal(total.kcal, 150.5);
    assert.equal(total.protein, 6.2);
    assert.equal(total.carbs, 13.3);
    assert.equal(total.fat, 2.9);
  });
});
