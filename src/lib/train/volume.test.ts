import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { completedSetCount, sessionVolumeKg } from "./volume";

const sample: ActiveWorkout = {
  id: "w1",
  userId: "u1",
  routineId: null,
  routineName: null,
  startedAt: "2026-01-01T10:00:00.000Z",
  restEndsAt: null,
  notes: "",
  exercises: [
    {
      exerciseId: "e1",
      name: "Bench",
      type: "weight_reps",
      targetSets: 3,
      targetReps: 5,
      restS: 120,
      lastWeightKg: 60,
      lastReps: 5,
      sets: [
        {
          id: "s0",
          setIndex: 0,
          weightKg: 40,
          reps: 8,
          rpe: null,
          isWarmup: true,
          completedAt: "2026-01-01T10:05:00.000Z",
        },
        {
          id: "s1",
          setIndex: 1,
          weightKg: 80,
          reps: 5,
          rpe: null,
          isWarmup: false,
          completedAt: "2026-01-01T10:10:00.000Z",
        },
        {
          id: "s2",
          setIndex: 2,
          weightKg: 80,
          reps: 5,
          rpe: null,
          isWarmup: false,
          completedAt: null,
        },
      ],
    },
  ],
};

describe("sessionVolumeKg", () => {
  it("counts completed working sets only", () => {
    assert.equal(sessionVolumeKg(sample), 400);
    assert.equal(completedSetCount(sample), 1);
  });
});
