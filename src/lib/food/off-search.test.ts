import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mapOffProduct } from "./off";

describe("mapOffProduct", () => {
  it("maps Search-a-licious hits with array brands", () => {
    const mapped = mapOffProduct("3017620422003", {
      code: "3017620422003",
      product_name: "Nutella",
      brands: ["xx:nutella"],
      nutriments: {
        "energy-kcal_100g": 539,
        proteins_100g: 6.3,
        carbohydrates_100g: 57.5,
        fat_100g: 30.9,
        fiber_100g: 0,
      },
    });
    assert.ok(mapped);
    assert.equal(mapped?.brand, "nutella");
    assert.equal(mapped?.source_ref, "off:3017620422003");
  });

  it("rejects products missing macros", () => {
    assert.equal(
      mapOffProduct("12345678", {
        product_name: "Mystery",
        nutriments: { proteins_100g: 1 },
      }),
      null,
    );
  });
});
