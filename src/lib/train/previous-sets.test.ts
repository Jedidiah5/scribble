import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  pickLatestSessionSets,
  previousSetForIndex,
  seedForSetIndex,
} from "./previous-sets";

describe("pickLatestSessionSets", () => {
  it("keeps working sets from the newest finished session", () => {
    const picked = pickLatestSessionSets(
      [
        {
          exerciseId: "lat",
          workoutId: "old",
          setIndex: 0,
          weightKg: 70,
          reps: 8,
          completedAt: "2026-12-01T10:00:00.000Z",
          isWarmup: false,
          endedAt: "2026-12-01T11:00:00.000Z",
        },
        {
          exerciseId: "lat",
          workoutId: "new",
          setIndex: 0,
          weightKg: 80,
          reps: 7,
          completedAt: "2026-12-20T10:00:00.000Z",
          isWarmup: false,
          endedAt: "2026-12-20T11:00:00.000Z",
        },
        {
          exerciseId: "lat",
          workoutId: "new",
          setIndex: 1,
          weightKg: 80,
          reps: 6,
          completedAt: "2026-12-20T10:05:00.000Z",
          isWarmup: false,
          endedAt: "2026-12-20T11:00:00.000Z",
        },
        {
          exerciseId: "lat",
          workoutId: "new",
          setIndex: 2,
          weightKg: 40,
          reps: 10,
          completedAt: "2026-12-20T09:50:00.000Z",
          isWarmup: true,
          endedAt: "2026-12-20T11:00:00.000Z",
        },
      ],
      ["lat"],
    );

    assert.deepEqual(picked.get("lat"), [
      { setIndex: 0, weightKg: 80, reps: 7 },
      { setIndex: 1, weightKg: 80, reps: 6 },
    ]);
  });
});

describe("seedForSetIndex", () => {
  it("uses the matching previous set and leaves extra rows blank", () => {
    const previous = [
      { setIndex: 0, weightKg: 80, reps: 7 },
      { setIndex: 1, weightKg: 80, reps: 6 },
    ];
    assert.deepEqual(seedForSetIndex(0, previous, { weightKg: 80, reps: 7 }), {
      weightKg: 80,
      reps: 7,
    });
    assert.deepEqual(seedForSetIndex(1, previous), { weightKg: 80, reps: 6 });
    assert.equal(seedForSetIndex(2, previous, { weightKg: 80, reps: 7 }), undefined);
  });

  it("falls back to the last working set when there is no session history", () => {
    assert.deepEqual(seedForSetIndex(2, [], { weightKg: 60, reps: 8 }), {
      weightKg: 60,
      reps: 8,
    });
  });
});

describe("previousSetForIndex", () => {
  it("returns the matching set, or a dash source when none exist", () => {
    assert.deepEqual(
      previousSetForIndex(
        [
          { setIndex: 0, weightKg: 80, reps: 7 },
          { setIndex: 1, weightKg: 80, reps: 6 },
        ],
        1,
      ),
      { setIndex: 1, weightKg: 80, reps: 6 },
    );
    assert.equal(previousSetForIndex([], 0), null);
    assert.deepEqual(
      previousSetForIndex(undefined, 2, { weightKg: 60, reps: 8 }),
      { setIndex: 2, weightKg: 60, reps: 8 },
    );
  });
});
