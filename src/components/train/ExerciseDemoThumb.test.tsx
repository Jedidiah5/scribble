import "../../test/setup-dom";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fireEvent, render } from "@testing-library/react";

import { ExerciseDemoThumb } from "./ExerciseDemoThumb";

describe("ExerciseDemoThumb", () => {
  it("shows a lazy still and never a canvas", () => {
    const { container } = render(
      <ExerciseDemoThumb name="Barbell Bench Press" sex="male" />,
    );
    const img = container.querySelector("img");
    assert.match(img?.getAttribute("src") ?? "", /male\/barbell-bench-press\.jpg$/);
    assert.equal(img?.getAttribute("loading"), "lazy");
    assert.equal(container.querySelector("canvas"), null);
  });

  it("falls back to an icon when the picture fails or does not exist", () => {
    const { container, rerender } = render(
      <ExerciseDemoThumb name="Barbell Bench Press" sex="male" />,
    );
    const img = container.querySelector("img");
    assert.ok(img);
    fireEvent.error(img);
    assert.equal(container.querySelector("img"), null);
    assert.ok(container.querySelector("svg"));
    rerender(<ExerciseDemoThumb name="Ab Wheel Rollout" sex="male" />);
    assert.ok(container.querySelector("svg"));
  });
});
