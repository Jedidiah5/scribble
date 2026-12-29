import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cappedPaceKgWeek,
  computeTargets,
  dailyKcalDelta,
  explainDailyTarget,
  isBelowSafetyFloor,
  PACE_KG_WEEK,
  safetyFloorKcal,
} from "./targets";

describe("safety and pace", () => {
  it("uses 1500/1200 floors", () => {
    assert.equal(safetyFloorKcal("male"), 1500);
    assert.equal(safetyFloorKcal("female"), 1200);
  });

  it("caps pace at 1% bodyweight", () => {
    assert.equal(cappedPaceKgWeek(80, 1.5), 0.8);
    assert.equal(cappedPaceKgWeek(80, 0.5), 0.5);
  });

  it("converts pace to daily kcal delta", () => {
    // 0.5 kg/week → 0.5 * 7700 / 7 ≈ 550
    assert.ok(Math.abs(dailyKcalDelta(0.5, "lose") - -550) < 0.01);
    assert.ok(Math.abs(dailyKcalDelta(0.5, "build") - 550) < 0.01);
    assert.equal(dailyKcalDelta(0.5, "maintain"), 0);
  });
});

describe("computeTargets", () => {
  const base = {
    weightKg: 80,
    heightCm: 180,
    ageYears: 30,
    sex: "male" as const,
    activityLevel: "moderate" as const,
    paceKgWeek: PACE_KG_WEEK.steady,
  };

  it("fixed lose applies deficit and stays above floor", () => {
    const t = computeTargets({
      ...base,
      goal: "lose",
      targetMode: "fixed",
    });
    // BMR 1780 × 1.55 = 2759; −550 ≈ 2209
    assert.equal(t.bmr, 1780);
    assert.equal(t.tdeeBaseline, 2759);
    assert.equal(t.kcalTarget, 2209);
    assert.equal(t.belowFloor, false);
    assert.ok(t.proteinG >= Math.round(1.6 * 80));
    assert.ok(t.fatG >= Math.round(0.6 * 80));
  });

  it("dynamic mode uses BMR × 1.2 baseline", () => {
    const t = computeTargets({
      ...base,
      goal: "maintain",
      targetMode: "dynamic",
      paceKgWeek: 0,
    });
    assert.equal(t.tdeeBaseline, Math.round(1780 * 1.2));
    assert.equal(t.kcalTarget, t.tdeeBaseline);
  });

  it("raises aggressive cuts to the safety floor", () => {
    const t = computeTargets({
      weightKg: 55,
      heightCm: 160,
      ageYears: 25,
      sex: "female",
      goal: "lose",
      activityLevel: "sedentary",
      targetMode: "fixed",
      paceKgWeek: cappedPaceKgWeek(55, 0.75),
    });
    assert.ok(t.kcalTarget >= 1200);
    if (t.belowFloor) {
      assert.equal(t.kcalTarget, 1200);
    }
  });

  it("flags manual overrides below the floor", () => {
    assert.equal(isBelowSafetyFloor(1400, "male"), true);
    assert.equal(isBelowSafetyFloor(1500, "male"), false);
  });

  it("puts a young adult male lose target clearly under maintenance", () => {
    const t = computeTargets({
      weightKg: 78,
      heightCm: 178,
      ageYears: 24,
      sex: "male",
      goal: "lose",
      activityLevel: "moderate",
      targetMode: "fixed",
      paceKgWeek: PACE_KG_WEEK.steady,
    });
    assert.ok(t.kcalTarget < t.tdeeBaseline);
    assert.ok(t.tdeeBaseline - t.kcalTarget >= 500);
    assert.ok(t.kcalTarget >= 1500);
    const line = explainDailyTarget({
      tdeeBaseline: t.tdeeBaseline,
      kcalTarget: t.kcalTarget,
      goal: "lose",
      paceKgWeek: 0.5,
    });
    assert.match(line, /Maintenance /);
    assert.match(line, /target /);
    assert.match(line, /lose 0.5 kg a week/);
  });

  it("makes a fast lose pace a larger deficit than steady", () => {
    const shared = {
      weightKg: 78,
      heightCm: 178,
      ageYears: 24,
      sex: "male" as const,
      goal: "lose" as const,
      activityLevel: "moderate" as const,
      targetMode: "fixed" as const,
    };
    const steady = computeTargets({
      ...shared,
      paceKgWeek: PACE_KG_WEEK.steady,
    });
    const fast = computeTargets({
      ...shared,
      paceKgWeek: PACE_KG_WEEK.fast,
    });
    assert.ok(fast.kcalTarget < steady.kcalTarget);
    assert.ok(fast.kcalTarget < fast.tdeeBaseline);
  });
});
