import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CATALOG_FOODS,
  CATALOG_PORTIONS,
  CATALOG_RECIPE_INGREDIENTS,
} from "./catalog-data";
import { rankLocalFoods } from "./search-rank";

describe("local food catalog", () => {
  it("includes Nigerian aliases, recipes, and UK foods from lab tables", () => {
    assert.ok(CATALOG_FOODS.length > 3000);
    const iyan = CATALOG_FOODS.find((food) => food.aliases.includes("iyan"));
    assert.ok(iyan);
    assert.equal(iyan?.source, "wafct");
    assert.ok((iyan?.kcal_per_100g ?? 0) > 0);

    const jollof = CATALOG_FOODS.find((food) => food.source_ref === "recipe:jollof");
    assert.ok(jollof);
    assert.equal(jollof?.is_recipe, true);
    assert.ok((jollof?.kcal_per_100g ?? 0) > 0);

    const beans = CATALOG_FOODS.find((food) =>
      /baked beans, canned in tomato sauce$/i.test(food.name),
    );
    assert.ok(beans);
    assert.equal(beans?.source, "cofid");
    assert.ok((beans?.kcal_per_100g ?? 0) > 0);
  });

  it("can find iyan and baked beans through ranked search", () => {
    const iyanHits = rankLocalFoods(CATALOG_FOODS, "iyan");
    assert.ok(iyanHits.length > 0);
    const beanHits = rankLocalFoods(CATALOG_FOODS, "baked beans");
    assert.ok(beanHits.length > 0);
  });

  it("ships recipe ingredients and Nigerian portions", () => {
    assert.ok(CATALOG_RECIPE_INGREDIENTS.length > 0);
    assert.ok(CATALOG_PORTIONS.length > 0);
  });
});
