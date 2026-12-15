import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { macrosWithinAtwater } from "./sanity";

describe("macrosWithinAtwater", () => {
  it("accepts exact Atwater kcal", () => {
    assert.equal(
      macrosWithinAtwater({
        kcal_per_100g: 4 * 10 + 4 * 20 + 9 * 5,
        protein_per_100g: 10,
        carbs_per_100g: 20,
        fat_per_100g: 5,
      }),
      true,
    );
  });

  it("rejects when kcal is more than 15% off", () => {
    assert.equal(
      macrosWithinAtwater({
        kcal_per_100g: 500,
        protein_per_100g: 10,
        carbs_per_100g: 20,
        fat_per_100g: 5,
      }),
      false,
    );
  });

  it("allows zero kcal with zero macros", () => {
    assert.equal(
      macrosWithinAtwater({
        kcal_per_100g: 0,
        protein_per_100g: 0,
        carbs_per_100g: 0,
        fat_per_100g: 0,
      }),
      true,
    );
  });
});
