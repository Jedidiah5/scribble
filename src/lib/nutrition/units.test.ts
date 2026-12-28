import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  displayWeight,
  kgFromLb,
  lbFromKg,
  profileUnitsFromWeight,
  storeWeightKg,
  weightUnitFromProfile,
} from "./units";

describe("weight units", () => {
  it("round-trips kg and lb", () => {
    assert.equal(Math.round(lbFromKg(kgFromLb(135)) * 10) / 10, 135);
  });

  it("maps profile units to kg or lb", () => {
    assert.equal(weightUnitFromProfile("imperial"), "lb");
    assert.equal(weightUnitFromProfile("metric"), "kg");
    assert.equal(profileUnitsFromWeight("lb"), "imperial");
  });

  it("converts display and stored gym weights", () => {
    assert.equal(displayWeight(100, "kg"), 100);
    assert.equal(displayWeight(100, "lb"), 220.5);
    assert.ok(Math.abs(storeWeightKg(220.5, "lb") - 100) < 0.05);
  });
});
