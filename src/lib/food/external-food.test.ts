import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chooseSavedFood,
  foodFromOff,
  foodFromUsda,
  mergeSearchFoods,
  offMissNeedsManual,
} from "./external-food";
import type { OffMappedFood } from "./off";
import type { FoodSummary } from "./types";
import { friendlyFoodError, MANUAL_LABEL_MESSAGE } from "./user-copy";
import type { UsdaMappedFood } from "./usda";

const offFood: OffMappedFood = {
  barcode: "3017620422003",
  name: "Nutella",
  brand: "Ferrero",
  region: "OTHER",
  kcal_per_100g: 539,
  protein_per_100g: 6.3,
  carbs_per_100g: 57.5,
  fat_per_100g: 30.9,
  fibre_per_100g: 0,
  source_ref: "off:3017620422003",
};

const usdaFood: UsdaMappedFood = {
  fdcId: 168878,
  name: "Rice, white, cooked",
  brand: null,
  dataType: "SR Legacy",
  kcal_per_100g: 130,
  protein_per_100g: 2.7,
  carbs_per_100g: 28.2,
  fat_per_100g: 0.3,
  fibre_per_100g: 0.4,
  source_ref: "usda:168878",
};

const catalogRice: FoodSummary = {
  id: "local-rice",
  name: "Rice, white, cooked",
  brand: null,
  aliases: [],
  region: "UK",
  source: "cofid",
  confidence: "lab",
  kcal_per_100g: 130,
  protein_per_100g: 2.7,
  carbs_per_100g: 28,
  fat_per_100g: 0.3,
  fibre_per_100g: 0.4,
  is_recipe: false,
};

describe("barcode OFF fallback", () => {
  it("maps a complete OFF product into a loggable food", () => {
    const food = foodFromOff(offFood, "local-off-1");
    assert.equal(food.id, "local-off-1");
    assert.equal(food.name, "Nutella");
    assert.equal(food.source, "off");
    assert.equal(food.confidence, "label");
    assert.equal(food.kcal_per_100g, 539);
  });

  it("asks for a manual label only when OFF has no product or incomplete macros", () => {
    assert.equal(offMissNeedsManual("not_found"), true);
    assert.equal(offMissNeedsManual("incomplete"), true);
    assert.equal(offMissNeedsManual("error"), false);
  });

  it("keeps a complete OFF product when server cache fails", () => {
    const mapped = foodFromOff(offFood, "local-off-1");
    const chosen = chooseSavedFood(null, null, mapped);
    assert.equal(chosen.id, "local-off-1");
    assert.equal(chosen.name, "Nutella");
  });

  it("prefers the server food when cache succeeds", () => {
    const mapped = foodFromOff(offFood, "local-off-1");
    const server = { ...mapped, id: "server-off-1" };
    assert.equal(chooseSavedFood(server, mapped, mapped).id, "server-off-1");
  });
});

describe("local USDA save", () => {
  it("maps a USDA hit into a local catalog food", () => {
    const food = foodFromUsda(usdaFood, "local-usda-1");
    assert.equal(food.id, "local-usda-1");
    assert.equal(food.source, "usda");
    assert.equal(food.region, "US");
    assert.equal(food.confidence, "lab");
    assert.equal(food.kcal_per_100g, 130);
  });

  it("falls back to the local USDA food when the cache POST fails", () => {
    const mapped = foodFromUsda(usdaFood, "local-usda-1");
    const chosen = chooseSavedFood(null, null, mapped);
    assert.equal(chosen.source, "usda");
    assert.equal(chosen.id, "local-usda-1");
  });

  it("reuses an existing local USDA row when present", () => {
    const mapped = foodFromUsda(usdaFood, "new-id");
    const local = foodFromUsda(usdaFood, "already-saved");
    assert.equal(chooseSavedFood(null, local, mapped).id, "already-saved");
  });
});

describe("mergeSearchFoods", () => {
  it("keeps catalog hits and appends unseen USDA foods", () => {
    const usda = foodFromUsda(usdaFood, "usda:168878");
    const extraRice = foodFromUsda(
      { ...usdaFood, fdcId: 1, name: "Rice, brown, cooked" },
      "usda:1",
    );
    const merged = mergeSearchFoods([catalogRice], [usda, extraRice]);
    assert.equal(merged[0]?.id, "local-rice");
    assert.equal(merged.some((food) => food.id === "usda:168878"), false);
    assert.equal(merged.some((food) => food.id === "usda:1"), true);
  });
});

describe("friendlyFoodError", () => {
  it("hides developer cache and config strings", () => {
    assert.equal(
      friendlyFoodError(
        "Connect the Scribble server to cache shared foods.",
        MANUAL_LABEL_MESSAGE,
      ),
      MANUAL_LABEL_MESSAGE,
    );
    assert.equal(
      friendlyFoodError("USDA_API_KEY is not configured", "fallback"),
      "fallback",
    );
  });
});
