import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { notesForFinishedWorkout } from "./session-notes";

const workout: ActiveWorkout = {
  id: "w1",
  userId: "u1",
  routineId: null,
  routineName: null,
  startedAt: "2026-12-29T10:00:00.000Z",
  restEndsAt: null,
  notes: "Felt strong",
  exercises: [
    {
      exerciseId: "lat",
      name: "Lat Pulldown",
      type: "weight_reps",
      targetSets: 3,
      targetReps: 8,
      restS: 120,
      lastWeightKg: 80,
      lastReps: 7,
      notes: "Pause at the chest",
      sets: [],
    },
  ],
};

describe("notesForFinishedWorkout", () => {
  it("keeps session notes and per-exercise notes together", () => {
    assert.equal(
      notesForFinishedWorkout(workout),
      "Felt strong\n\nLat Pulldown: Pause at the chest",
    );
  });
});
