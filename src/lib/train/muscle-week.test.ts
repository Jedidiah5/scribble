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
  it("maps biceps and triceps onto arms", () => {
    assert.equal(toMuscleMapGroup("biceps"), "arms");
    assert.equal(toMuscleMapGroup("triceps"), "arms");
    assert.equal(toMuscleMapGroup("Arms"), "arms");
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
    assert.equal(summary.arms.sets, 2);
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
  it("lets arms include both biceps and triceps library rows", () => {
    assert.deepEqual(libraryMusclesForFilter("arms"), [
      "biceps",
      "triceps",
      "arms",
    ]);
    assert.equal(exerciseMatchesMuscleFilter("biceps", "arms"), true);
    assert.equal(exerciseMatchesMuscleFilter("triceps", "arms"), true);
    assert.equal(exerciseMatchesMuscleFilter("chest", "arms"), false);
    assert.equal(exerciseMatchesMuscleFilter("chest", null), true);
  });
});
