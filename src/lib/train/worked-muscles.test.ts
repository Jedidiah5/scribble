import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { workedMusclesForExercises } from "./worked-muscles";

describe("workedMusclesForExercises", () => {
  it("maps demo muscles onto the figure groups", () => {
    const worked = workedMusclesForExercises([
      { name: "Lat Pulldown" },
      { name: "Barbell Bench Press" },
    ]);
    assert.equal(worked.has("back"), true);
    assert.equal(worked.has("chest"), true);
    assert.equal(worked.has("biceps"), true);
    assert.equal(worked.has("triceps"), true);
  });
});
