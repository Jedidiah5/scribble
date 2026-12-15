import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { estimateStepsKcal, estimateWorkoutKcal, stepsToKm } from "./burn";
import { estimateOneRm } from "./onerm";

describe("burn estimates", () => {
  it("converts steps to km from height", () => {
    // 180 cm → stride 0.747 m; 1000 steps → 0.747 km
    assert.ok(Math.abs(stepsToKm(1000, 180) - 0.747) < 0.001);
  });

  it("estimates step kcal", () => {
    const kcal = estimateStepsKcal({ steps: 10000, weightKg: 80, heightCm: 180 });
    // 10k steps → 7.47 km × 0.5 × 80 ≈ 298.8
    assert.ok(Math.abs(kcal - 298.8) < 0.5);
  });

  it("estimates strength workout kcal", () => {
    // (5-1)*80*1 = 320
    assert.equal(estimateWorkoutKcal({ weightKg: 80, hours: 1 }), 320);
  });
});

describe("estimateOneRm", () => {
  it("uses Epley", () => {
    assert.equal(estimateOneRm(100, 1), 100);
    assert.equal(estimateOneRm(100, 5), 100 * (1 + 5 / 30));
  });
});
