import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";
import {
  demoForExercise,
  demoPosterUrl,
  isNoDemoExercise,
  mappedClipIds,
  mappedDemoCount,
  NO_DEMO_EXERCISES,
} from "./exercise-demos";
import { TALKTOFIT_CLIP_ID_SET } from "./talktofit-clip-ids";

describe("exercise demos", () => {
  it("maps every seeded lift or lists it as having no demo", () => {
    const missing: string[] = [];
    const unexpectedNoDemo: string[] = [];
    for (const seed of EXERCISE_SEEDS) {
      const demo = demoForExercise(seed.name);
      const listed = isNoDemoExercise(seed.name);
      if (demo == null && !listed) missing.push(seed.name);
      if (demo != null && listed) unexpectedNoDemo.push(seed.name);
    }
    assert.deepEqual(missing, []);
    assert.deepEqual(unexpectedNoDemo, []);
    assert.deepEqual([...NO_DEMO_EXERCISES], ["Ab Wheel Rollout"]);
    assert.equal(mappedDemoCount(), EXERCISE_SEEDS.length - NO_DEMO_EXERCISES.length);
  });

  it("gives bench press a clip, muscles, and steps", () => {
    const demo = demoForExercise("Barbell Bench Press");
    assert.ok(demo);
    assert.equal(demo.clipId, "barbell-bench-press");
    assert.equal(demo.muscles[0]?.name, "Chest");
    assert.ok(demo.steps.length >= 3);
  });

  it("matches library names regardless of case or extra spaces", () => {
    const demo = demoForExercise("  barbell   bench press ");
    assert.ok(demo);
    assert.equal(demo.clipId, "barbell-bench-press");
  });

  it("maps every demo clip to a TalktoFit id with male and female posters", () => {
    const missingCatalog: string[] = [];
    const missingPosters: string[] = [];
    for (const clipId of mappedClipIds()) {
      if (!TALKTOFIT_CLIP_ID_SET.has(clipId)) missingCatalog.push(clipId);
      for (const sex of ["male", "female"] as const) {
        const file = join(process.cwd(), "public", demoPosterUrl(clipId, sex));
        if (!existsSync(file)) missingPosters.push(`${sex}/${clipId}.jpg`);
      }
    }
    assert.deepEqual(missingCatalog, []);
    assert.deepEqual(missingPosters, []);
  });

  it("has the machines people look for in a gym", () => {
    const names = EXERCISE_SEEDS.map((seed) => seed.name);
    for (const name of ["Chest Press Machine", "Chest Fly Machine (Pec Deck)", "Shoulder Press Machine", "Seated Leg Curl", "Hip Abduction Machine"])
      assert.ok(names.includes(name), name);
    assert.equal(new Set(names).size, names.length);
  });
});
