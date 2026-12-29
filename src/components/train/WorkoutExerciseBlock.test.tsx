import "../../test/setup-dom";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import type { ActiveExercise } from "@/lib/db/dexie";
import { WorkoutExerciseBlock } from "./WorkoutExerciseBlock";

function sampleExercise(): ActiveExercise {
  return {
    exerciseId: "ex-ab-wheel",
    name: "Ab Wheel Rollout",
    type: "weight_reps",
    targetSets: 1,
    targetReps: 8,
    restS: 90,
    lastWeightKg: null,
    lastReps: null,
    previousSets: [],
    notes: "",
    sets: [
      {
        id: "set-1",
        setIndex: 0,
        weightKg: null,
        reps: null,
        rpe: null,
        isWarmup: false,
        completedAt: null,
      },
    ],
  };
}

function Harness() {
  const [exercise, setExercise] = useState(sampleExercise);
  const [pending, setPending] = useState(false);

  return (
    <WorkoutExerciseBlock
      exercise={exercise}
      sex="male"
      unit="kg"
      pending={pending}
      onOpen={() => {}}
      onRest={() => {}}
      onNote={() => {}}
      onMenu={() => {}}
      onPatchSet={(setId, patch) => {
        setPending(true);
        setExercise((current) => ({
          ...current,
          sets: current.sets.map((set) =>
            set.id === setId ? { ...set, ...patch } : set,
          ),
        }));
        queueMicrotask(() => setPending(false));
      }}
      onComplete={() => {}}
      onAddSet={() => {}}
    />
  );
}

describe("WorkoutExerciseBlock set inputs", () => {
  it("keeps the same weight field focused while typing 57.5", async () => {
    const user = userEvent.setup();
    const view = render(<Harness />);
    const input = view.getByLabelText(
      "Ab Wheel Rollout set 1 weight",
    ) as HTMLInputElement;

    await user.click(input);
    const focused = document.activeElement;
    assert.equal(focused, input);

    await user.type(input, "57.5");

    assert.equal(document.activeElement, focused);
    assert.equal(input.value, "57.5");
    assert.equal(input.disabled, false);
    view.unmount();
  });

  it("keeps the same reps field focused while typing 12", async () => {
    const user = userEvent.setup();
    const view = render(<Harness />);
    const input = view.getByLabelText(
      "Ab Wheel Rollout set 1 reps",
    ) as HTMLInputElement;

    await user.click(input);
    const focused = document.activeElement;
    assert.equal(focused, input);

    await user.type(input, "12");

    assert.equal(document.activeElement, focused);
    assert.equal(input.value, "12");
    view.unmount();
  });
});
