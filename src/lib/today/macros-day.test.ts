import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  proteinNudge,
  TRAINING_DAY_CARB_BUMP_G,
  trainingDayMacros,
} from "./macros-day";

describe("trainingDayMacros", () => {
  const base = { kcal: 2200, protein: 160, carbs: 220, fat: 70 };

  it("returns base targets on rest days", () => {
    const r = trainingDayMacros(base, false);
    assert.equal(r.isTrainingDay, false);
    assert.equal(r.carbs, 220);
    assert.equal(r.kcal, 2200);
  });

  it("bumps carbs and kcal on training days", () => {
    const r = trainingDayMacros(base, true);
    assert.equal(r.isTrainingDay, true);
    assert.equal(r.carbs, 220 + TRAINING_DAY_CARB_BUMP_G);
    assert.equal(r.kcal, 2200 + TRAINING_DAY_CARB_BUMP_G * 4);
    assert.equal(r.protein, 160);
  });
});

describe("proteinNudge", () => {
  it("returns null without a workout or when protein is on track", () => {
    assert.equal(
      proteinNudge({
        isTrainingDay: false,
        proteinEaten: 40,
        proteinTarget: 160,
      }),
      null,
    );
    assert.equal(
      proteinNudge({
        isTrainingDay: true,
        proteinEaten: 100,
        proteinTarget: 160,
      }),
      null,
    );
  });

  it("nudges when training and under 60% protein", () => {
    const msg = proteinNudge({
      isTrainingDay: true,
      proteinEaten: 40,
      proteinTarget: 160,
    });
    assert.ok(msg);
    assert.match(msg!, /120g protein/);
  });
});
