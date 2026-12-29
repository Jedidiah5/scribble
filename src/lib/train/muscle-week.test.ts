import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  exerciseMatchesMuscleFilter,
  libraryMusclesForFilter,
  muscleShadeIntensity,
  summarizeMuscleWeek,
  toMuscleMapGroup,
  type WeeklySetInput,
} from "./muscle-week";

const NOW = new Date("2026-12-28T12:00:00.000Z");

function setRow(
  partial: Partial<WeeklySetInput> & Pick<WeeklySetInput, "muscleGroup">,
): WeeklySetInput {
  return {
    completedAt: "2026-12-28T10:00:00.000Z",
    isWarmup: false,
    endedAt: "2026-12-28T11:00:00.000Z",
    ...partial,
  };
}

describe("toMuscleMapGroup", () => {
  it("keeps biceps, triceps, and forearms as their own figure groups", () => {
    assert.equal(toMuscleMapGroup("biceps"), "biceps");
    assert.equal(toMuscleMapGroup("triceps"), "triceps");
    assert.equal(toMuscleMapGroup("forearms"), "forearms");
    assert.equal(toMuscleMapGroup("Arms"), "biceps");
  });

  it("keeps the figure groups and drops unknown labels", () => {
    assert.equal(toMuscleMapGroup("chest"), "chest");
    assert.equal(toMuscleMapGroup("full_body"), null);
    assert.equal(toMuscleMapGroup(null), null);
    assert.equal(toMuscleMapGroup("  "), null);
  });
});

describe("summarizeMuscleWeek", () => {
  it("counts working sets from the last 7 days and ignores warm-ups", () => {
    const summary = summarizeMuscleWeek(
      [
        setRow({ muscleGroup: "chest" }),
        setRow({ muscleGroup: "chest" }),
        setRow({ muscleGroup: "chest", isWarmup: true }),
        setRow({ muscleGroup: "chest", completedAt: null }),
        setRow({
          muscleGroup: "back",
          endedAt: "2026-12-20T11:00:00.000Z",
        }),
        setRow({ muscleGroup: "biceps" }),
        setRow({ muscleGroup: "triceps" }),
      ],
      NOW,
    );

    assert.equal(summary.chest.sets, 2);
    assert.equal(summary.back.sets, 0);
    assert.equal(summary.biceps.sets, 1);
    assert.equal(summary.triceps.sets, 1);
    assert.ok(summary.chest.intensity > 0);
    assert.equal(summary.back.intensity, 0);
  });

  it("shades more recent, higher-volume work darker", () => {
    const recent = muscleShadeIntensity(12, 0);
    const older = muscleShadeIntensity(3, 6);
    assert.ok(recent > older);
    assert.equal(muscleShadeIntensity(0, 0), 0);
    assert.equal(muscleShadeIntensity(4, null), 0);
  });
});

describe("exerciseMatchesMuscleFilter", () => {
  it("filters the library to the tapped figure group", () => {
    assert.deepEqual(libraryMusclesForFilter("biceps"), ["biceps"]);
    assert.equal(exerciseMatchesMuscleFilter("biceps", "biceps"), true);
    assert.equal(exerciseMatchesMuscleFilter("triceps", "biceps"), false);
    assert.equal(exerciseMatchesMuscleFilter("chest", "biceps"), false);
    assert.equal(exerciseMatchesMuscleFilter("chest", null), true);
  });
});
