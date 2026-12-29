import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";
import { demoForExercise, mappedDemoCount } from "./exercise-demos";

describe("exercise demos", () => {
  it("maps every seeded lift except the ab-wheel fallback", () => {
    const missing = EXERCISE_SEEDS.filter(
      (seed) => demoForExercise(seed.name) == null,
    ).map((seed) => seed.name);
    assert.deepEqual(missing, ["Ab Wheel Rollout"]);
    assert.equal(mappedDemoCount(), 38);
  });

  it("gives bench press a clip, muscles, and steps", () => {
    const demo = demoForExercise("Barbell Bench Press");
    assert.ok(demo);
    assert.equal(demo.clipId, "barbell-bench-press");
    assert.equal(demo.muscles[0]?.name, "Chest");
    assert.ok(demo.steps.length >= 3);
  });
});
