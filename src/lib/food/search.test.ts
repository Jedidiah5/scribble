import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hasGoodLocalMatch } from "./search";
import type { FoodSummary } from "./types";

const sample = (name: string, aliases: string[] = []): FoodSummary => ({
  id: "00000000-0000-0000-0000-000000000001",
  name,
  brand: null,
  aliases,
  region: "UK",
  source: "cofid",
  confidence: "lab",
  kcal_per_100g: 100,
  protein_per_100g: 5,
  carbs_per_100g: 10,
  fat_per_100g: 2,
  fibre_per_100g: 1,
  is_recipe: false,
});

describe("hasGoodLocalMatch", () => {
  it("is false for short query or empty list", () => {
    assert.equal(hasGoodLocalMatch("a", [sample("apple")]), false);
    assert.equal(hasGoodLocalMatch("apple", []), false);
  });

  it("matches name and alias contains", () => {
    assert.equal(hasGoodLocalMatch("iyan", [sample("Pounded yam", ["iyan"])]), true);
    assert.equal(hasGoodLocalMatch("bean", [sample("Baked beans")]), true);
  });

  it("rejects unrelated hits", () => {
    assert.equal(hasGoodLocalMatch("quinoa", [sample("Rice, white")]), false);
  });
});
