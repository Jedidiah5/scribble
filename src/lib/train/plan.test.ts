import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";
import { demoForExercise } from "./exercise-demos";
import {
  backToBack,
  BODY_PARTS,
  buildPlan,
  cleanDays,
  splitLine,
  swapKey,
  USUAL_DAYS,
  type Cardio,
  type Focus,
  type PlanAnswers,
} from "./plan";

const answers = (over: Partial<PlanAnswers> = {}): PlanAnswers => ({
  place: "gym",
  level: "new",
  days: [0, 2, 4],
  focus: "even",
  cardio: "none",
  ...over,
});

const every: PlanAnswers[] = [];
for (const place of ["gym", "home"] as const)
  for (const level of ["new", "some", "regular"] as const)
    for (const days of Object.values(USUAL_DAYS))
      for (const focus of ["even", ...BODY_PARTS] as Focus[])
        for (const cardio of ["none", "after", "own-day"] as Cardio[])
          every.push({ place, level, days, focus, cardio });

describe("buildPlan", () => {
  it("trains every part at least twice from two days a week up", () => {
    for (const given of every.filter((a) => a.days.length > 1)) {
      for (const { part, count } of buildPlan(given).times) {
        assert.ok(count >= 2, `${part} ${count} for ${JSON.stringify(given)}`);
      }
    }
  });

  it("never repeats an exercise in a workout, and only uses ones with a demo", () => {
    const library = new Map(EXERCISE_SEEDS.map((seed) => [seed.name, seed]));
    for (const given of every) {
      for (const workout of buildPlan(given).workouts) {
        const names = workout.exercises.map((e) => e.name);
        assert.equal(new Set(names).size, names.length, names.join(", "));
        for (const name of names) {
          const seed = library.get(name);
          assert.ok(seed, `${name} is not in the library`);
          assert.ok(demoForExercise(name), `${name} has no demo`);
          if (given.place === "home") {
            assert.ok(["bodyweight", "dumbbell"].includes(seed.equipment), `${name} at home`);
          }
        }
      }
    }
  });

  it("uses the days they picked, in order", () => {
    const plan = buildPlan(answers({ days: [5, 1, 3] }));
    assert.deepEqual(plan.workouts.map((w) => [w.name, w.day]), [
      ["Full body A", 1],
      ["Full body B", 3],
      ["Full body C", 5],
    ]);
  });

  it("gives workouts names that can be told apart", () => {
    for (const given of every) {
      const names = buildPlan(given).workouts.map((w) => w.name);
      assert.equal(new Set(names).size, names.length);
    }
    assert.deepEqual(
      buildPlan(answers({ days: USUAL_DAYS[5]! })).workouts.map((w) => w.name),
      ["Upper", "Lower", "Push", "Pull", "Legs"],
    );
  });

  it("does more of what they want to focus on", () => {
    const sets = (focus: Focus) =>
      buildPlan(answers({ days: USUAL_DAYS[4]!, focus }))
        .workouts.flatMap((w) => w.exercises)
        .filter((e) => e.parts[0] === focus || (focus === "even" && e.parts[0] === "Back"))
        .reduce((total, e) => total + e.sets, 0);
    assert.ok(sets("Back") > sets("even"));
  });

  it("swaps one exercise and leaves the rest", () => {
    const before = buildPlan(answers()).workouts[0]!.exercises.map((e) => e.name);
    const after = buildPlan(answers(), { [swapKey(3, 0, "squat")]: 1 }).workouts[0]!.exercises.map(
      (e) => e.name,
    );
    assert.deepEqual([before[0], after[0]], ["Leg Press", "Back Squat"]);
    assert.deepEqual(before.slice(1), after.slice(1));
  });

  it("puts cardio on a day off", () => {
    assert.equal(buildPlan(answers({ cardio: "own-day" })).cardioDay, 1);
    assert.equal(buildPlan(answers({ cardio: "after" })).cardioDay, null);
  });
});

describe("days", () => {
  it("tidies what was picked and never leaves the week empty", () => {
    assert.deepEqual(cleanDays([4, 4, 0, 9]), [0, 4]);
    assert.deepEqual(cleanDays([0, 1, 2, 3, 4, 5, 6]).length, 6);
    assert.deepEqual(cleanDays([]), [0, 2, 4]);
  });

  it("notices full body days with no rest, Sunday to Monday included", () => {
    assert.equal(backToBack([0, 2, 4]), false);
    assert.equal(backToBack([1, 2]), true);
    assert.equal(backToBack([0, 6]), true);
    assert.equal(backToBack([0, 1, 3, 4]), false);
  });

  it("talks beginners down from five days", () => {
    assert.match(splitLine(USUAL_DAYS[6]!, "new"), /Three days is plenty/);
    assert.doesNotMatch(splitLine(USUAL_DAYS[6]!, "regular"), /plenty/);
  });
});
