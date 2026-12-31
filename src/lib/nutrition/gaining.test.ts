import assert from "node:assert/strict";
import { describe, it } from "node:test";

import foods from "@/lib/local/data/foods.json";
import { shiftDay } from "@/lib/today/streak";
import { computeTargets } from "./targets";
import { checkGain, kcalStatus, TOP_UPS, topUpsFor, weeklyWeightChange } from "./gaining";

const TODAY = "2026-12-31";
const weighIns = (...rows: [daysAgo: number, kg: number][]) =>
  rows.map(([ago, kg]) => ({ date: shiftDay(TODAY, -ago), kg }));

describe("kcalStatus", () => {
  it("never warns someone who is gaining for eating enough", () => {
    assert.deepEqual(kcalStatus(400, true), { label: "kcal to go", warn: false });
    assert.deepEqual(kcalStatus(-120, true), { label: "kcal past your goal", warn: false });
    assert.deepEqual(kcalStatus(-120, false), { label: "kcal over", warn: true });
    assert.deepEqual(kcalStatus(400, false), { label: "kcal left", warn: false });
  });
});

describe("weeklyWeightChange", () => {
  it("reads kilos a week", () => {
    const change = weeklyWeightChange(weighIns([21, 60], [14, 60.5], [7, 61], [0, 61.5]), TODAY);
    assert.ok(Math.abs(change! - 0.5) < 1e-9);
  });

  it("waits for a week of weigh-ins", () => {
    assert.equal(weeklyWeightChange(weighIns([0, 60]), TODAY), null);
    assert.equal(weeklyWeightChange(weighIns([3, 60], [0, 61]), TODAY), null);
    assert.equal(weeklyWeightChange(weighIns([90, 55], [0, 61]), TODAY), null);
  });
});

describe("checkGain", () => {
  it("compares the change with the plan", () => {
    assert.equal(checkGain(null, 0.5), "unknown");
    assert.equal(checkGain(0.1, 0.5), "slow");
    assert.equal(checkGain(-0.3, 0.25), "slow");
    assert.equal(checkGain(0.45, 0.5), "on-plan");
    assert.equal(checkGain(1.1, 0.5), "fast");
  });
});

describe("top-ups", () => {
  it("match the food list", () => {
    const byName = new Map(foods.map((food) => [food.name, food.kcal_per_100g]));
    for (const item of TOP_UPS) {
      const per100 = byName.get(item.food);
      assert.ok(per100 != null, item.food);
      assert.ok(Math.abs((per100 * item.grams) / 100 - item.kcal) < 1, item.food);
    }
  });

  it("fit what is left", () => {
    for (let day = 0; day < TOP_UPS.length; day += 1) {
      const date = shiftDay(TODAY, day);
      assert.equal(topUpsFor(900, date).length, 3);
      assert.equal(topUpsFor(0, date).length, 0);
      const small = topUpsFor(150, date);
      assert.ok(small.length >= 1 && small.every((item) => item.kcal <= 250));
    }
  });
});

describe("gaining targets", () => {
  it("adds calories and leaves room for fat", () => {
    const person = {
      weightKg: 60,
      heightCm: 170,
      ageYears: 30,
      sex: "female",
      activityLevel: "moderate",
      targetMode: "fixed",
      paceKgWeek: 0.5,
    } as const;
    const gain = computeTargets({ ...person, goal: "build" });
    const stay = computeTargets({ ...person, goal: "maintain" });
    assert.equal(gain.kcalTarget - stay.kcalTarget, 550);
    assert.equal(gain.fatG, 60);
    const total = gain.proteinG * 4 + gain.carbsG * 4 + gain.fatG * 9;
    assert.ok(Math.abs(total - gain.kcalTarget) < 10);
  });
});
