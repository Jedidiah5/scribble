import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ActiveWorkout } from "@/lib/db/dexie";
import {
  beatPersonalRecord,
  dominantMuscle,
  sessionBestOneRm,
} from "./finish-celebration";

const workout: ActiveWorkout = {
  id: "w1",
  userId: "u1",
  routineId: null,
  routineName: null,
  startedAt: "2026-12-29T10:00:00.000Z",
  restEndsAt: null,
  notes: "",
  exercises: [
    {
      exerciseId: "bench",
      name: "Barbell Bench Press",
      type: "weight_reps",
      targetSets: 3,
      targetReps: 6,
      restS: 120,
      lastWeightKg: null,
      lastReps: null,
      sets: [
        {
          id: "s1",
          setIndex: 0,
          weightKg: 80,
          reps: 6,
          rpe: null,
          isWarmup: false,
          completedAt: "2026-12-29T10:05:00.000Z",
        },
        {
          id: "s2",
          setIndex: 1,
          weightKg: 82.5,
          reps: 5,
          rpe: null,
          isWarmup: false,
          completedAt: "2026-12-29T10:08:00.000Z",
        },
      ],
    },
    {
      exerciseId: "fly",
      name: "Dumbbell Fly",
      type: "weight_reps",
      targetSets: 2,
      targetReps: 12,
      restS: 90,
      lastWeightKg: null,
      lastReps: null,
      sets: [
        {
          id: "s3",
          setIndex: 0,
          weightKg: 14,
          reps: 12,
          rpe: null,
          isWarmup: false,
          completedAt: "2026-12-29T10:12:00.000Z",
        },
      ],
    },
  ],
};

describe("finish celebration", () => {
  it("picks the muscle with the most completed sets", () => {
    const muscle = dominantMuscle(
      workout,
      new Map([
        ["bench", "chest"],
        ["fly", "chest"],
      ]),
    );
    assert.equal(muscle, "chest");
  });

  it("flags a new estimated 1RM", () => {
    const session = sessionBestOneRm(workout);
    assert.equal(
      beatPersonalRecord(session, new Map([["bench", 90], ["fly", 10]])),
      true,
    );
    assert.equal(
      beatPersonalRecord(session, new Map([["bench", 120], ["fly", 30]])),
      false,
    );
  });
});
