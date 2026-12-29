import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  blobProgressMood,
  clampProgressRatio,
  dailyProgressRatios,
  DEFAULT_STEPS_GOAL,
} from "./blob-progress";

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

describe("dailyProgressRatios", () => {
  it("clamps calories, protein, and steps independently", () => {
    const ratios = dailyProgressRatios({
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
    const ratios = dailyProgressRatios({
      kcalEaten: 0,
      kcalTarget: 2000,
      proteinEaten: 0,
      proteinTarget: 160,
      steps: DEFAULT_STEPS_GOAL,
    });
    assert.equal(ratios.steps, 1);
  });
});

describe("blobProgressMood", () => {
  it("averages the three goals for happiness and fullness", () => {
    const mood = blobProgressMood({
      calories: 0.5,
      protein: 1,
      steps: 0.25,
    });
    assert.ok(Math.abs(mood.happiness - 1.75 / 3) < 1e-9);
    assert.equal(mood.fullness, mood.happiness);
    assert.equal(mood.goalsHit, 1);
  });

  it("counts every closed goal", () => {
    const mood = blobProgressMood({ calories: 1, protein: 1, steps: 1 });
    assert.equal(mood.happiness, 1);
    assert.equal(mood.goalsHit, 3);
  });
});
