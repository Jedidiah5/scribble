import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  clampProgressRatio,
  dailyRingRatios,
  DEFAULT_STEPS_GOAL,
  ringArcRadians,
} from "./progress-rings";

describe("clampProgressRatio", () => {
  it("returns 0 for empty or invalid inputs", () => {
    assert.equal(clampProgressRatio(0, 2000), 0);
    assert.equal(clampProgressRatio(-10, 2000), 0);
    assert.equal(clampProgressRatio(500, 0), 0);
    assert.equal(clampProgressRatio(500, -100), 0);
    assert.equal(clampProgressRatio(Number.NaN, 2000), 0);
    assert.equal(clampProgressRatio(500, Number.POSITIVE_INFINITY), 0);
  });

  it("returns the raw ratio when under the target", () => {
    assert.equal(clampProgressRatio(500, 2000), 0.25);
    assert.equal(clampProgressRatio(80, 160), 0.5);
  });

  it("clamps over-target progress to 1", () => {
    assert.equal(clampProgressRatio(2500, 2000), 1);
    assert.equal(clampProgressRatio(12_000, 10_000), 1);
  });
});

describe("ringArcRadians", () => {
  it("maps a clamped ratio onto a full turn", () => {
    assert.equal(ringArcRadians(0), 0);
    assert.equal(ringArcRadians(0.5), Math.PI);
    assert.equal(ringArcRadians(1), Math.PI * 2);
    assert.equal(ringArcRadians(1.4), Math.PI * 2);
    assert.equal(ringArcRadians(-0.2), 0);
  });
});

describe("dailyRingRatios", () => {
  it("clamps calories, protein, and steps independently", () => {
    const ratios = dailyRingRatios({
      kcalEaten: 1000,
      kcalTarget: 2000,
      proteinEaten: 200,
      proteinTarget: 160,
      steps: 2500,
    });
    assert.equal(ratios.calories, 0.5);
    assert.equal(ratios.protein, 1);
    assert.equal(ratios.steps, 0.25);
  });

  it("uses the default steps goal when none is given", () => {
    const ratios = dailyRingRatios({
      kcalEaten: 0,
      kcalTarget: 2000,
      proteinEaten: 0,
      proteinTarget: 160,
      steps: DEFAULT_STEPS_GOAL,
    });
    assert.equal(ratios.steps, 1);
  });
});
