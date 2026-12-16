import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeDayBurn } from "./day-burn";

describe("computeDayBurn", () => {
  it("fixed mode: burns are display-only, no earn-back", () => {
    const r = computeDayBurn({
      targetMode: "fixed",
      eatBackPct: 50,
      kcalTarget: 2200,
      foodKcal: 1800,
      steps: 10000,
      weightKg: 80,
      heightCm: 180,
      workoutKcal: 320,
    });
    assert.equal(r.earnedKcal, 0);
    assert.equal(r.allowanceKcal, 2200);
    assert.equal(r.leftKcal, 400);
    assert.ok(r.stepsKcalEst > 0);
    assert.equal(r.workoutKcalEst, 320);
    assert.equal(r.outKcalEst, r.stepsKcalEst + 320);
  });

  it("dynamic mode: earns eat_back_pct of estimated out", () => {
    const r = computeDayBurn({
      targetMode: "dynamic",
      eatBackPct: 50,
      kcalTarget: 1800,
      foodKcal: 1500,
      steps: 0,
      weightKg: 80,
      heightCm: 180,
      workoutKcal: 320,
    });
    assert.equal(r.earnedKcal, 160);
    assert.equal(r.allowanceKcal, 1960);
    assert.equal(r.leftKcal, 460);
  });

  it("skips step burn without weight or height", () => {
    const r = computeDayBurn({
      targetMode: "fixed",
      eatBackPct: 50,
      kcalTarget: 2000,
      foodKcal: 0,
      steps: 10000,
      weightKg: null,
      heightCm: 180,
      workoutKcal: 0,
    });
    assert.equal(r.stepsKcalEst, 0);
  });
});
