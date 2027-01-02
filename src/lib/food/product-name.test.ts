import assert from "node:assert/strict";
import { test } from "node:test";

import { typicalPortion } from "./count-portions";
import { cleanProductName, foodName } from "./product-name";

test("takes prices out of scanned names", () => {
  assert.equal(cleanProductName("Maryland DOUBLE CHOC and £1.50"), "Maryland Double Choc");
  assert.equal(cleanProductName("Crisps PM £1.25 32.5g"), "Crisps 32.5g");
  assert.equal(cleanProductName("Cola £1 PMP"), "Cola");
  assert.equal(cleanProductName("Shortbread (£2)"), "Shortbread");
});

test("leaves good names alone", () => {
  for (const name of ["Salt and Vinegar Crisps", "BBQ Sauce", "7UP Free", "Half & Half", "Coca-Cola Zero", "5% Fat Mince", "Milk and"])
    assert.equal(cleanProductName(name), name);
  assert.equal(cleanProductName("£1"), "£1");
  assert.equal(foodName({ name: "MY SOUP £2", source: "user" }), "MY SOUP £2");
});

test("a Maryland cookie is counted even when its name never says cookie", () => {
  assert.deepEqual(typicalPortion("Maryland Double Choc"), { unit: "cookie", grams: 10, from: "typical" });
  assert.deepEqual(typicalPortion("Maryland Choc Chip Cookies"), { unit: "cookie", grams: 10, from: "typical" });
  assert.equal(typicalPortion("Chicken Maryland"), null);
});
