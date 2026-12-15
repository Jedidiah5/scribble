import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mapUsdaFood } from "./usda";

describe("mapUsdaFood", () => {
  it("maps search-style flat nutrients", () => {
    const mapped = mapUsdaFood({
      fdcId: 1,
      description: "Cheese, cheddar",
      foodNutrients: [
        { nutrientId: 1003, nutrientNumber: "203", value: 24 },
        { nutrientId: 1004, nutrientNumber: "204", value: 33 },
        { nutrientId: 1005, nutrientNumber: "205", value: 1.3 },
        { nutrientId: 1008, nutrientNumber: "208", value: 403, unitName: "KCAL" },
        { nutrientId: 1079, nutrientNumber: "291", value: 0 },
      ],
    });
    assert.ok(mapped);
    assert.equal(mapped?.kcal_per_100g, 403);
    assert.equal(mapped?.protein_per_100g, 24);
    assert.equal(mapped?.source_ref, "usda:1");
  });

  it("maps detail-style nested nutrients", () => {
    const mapped = mapUsdaFood({
      fdcId: 173944,
      description: "Bananas, raw",
      foodNutrients: [
        {
          amount: 1.09,
          nutrient: { id: 1003, number: "203", name: "Protein", unitName: "g" },
        },
        {
          amount: 0.33,
          nutrient: {
            id: 1004,
            number: "204",
            name: "Total lipid (fat)",
            unitName: "g",
          },
        },
        {
          amount: 22.84,
          nutrient: {
            id: 1005,
            number: "205",
            name: "Carbohydrate, by difference",
            unitName: "g",
          },
        },
        {
          amount: 89,
          nutrient: { id: 1008, number: "208", name: "Energy", unitName: "kcal" },
        },
      ],
    });
    assert.ok(mapped);
    assert.equal(mapped?.name, "Bananas, raw");
    assert.equal(mapped?.kcal_per_100g, 89);
  });

  it("rejects incomplete macros", () => {
    assert.equal(
      mapUsdaFood({
        fdcId: 2,
        description: "Mystery",
        foodNutrients: [{ nutrientId: 1003, value: 1 }],
      }),
      null,
    );
  });
});
