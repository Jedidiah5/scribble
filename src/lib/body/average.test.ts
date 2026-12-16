import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { latestPerDay, sevenDayWeightAverage } from "./average";

describe("latestPerDay", () => {
  it("keeps one value per date (last wins)", () => {
    const rows = latestPerDay([
      { date: "2026-03-01", value: 80 },
      { date: "2026-03-01", value: 81 },
      { date: "2026-03-02", value: 80.5 },
    ]);
    assert.deepEqual(rows, [
      { date: "2026-03-01", value: 81 },
      { date: "2026-03-02", value: 80.5 },
    ]);
  });
});

describe("sevenDayWeightAverage", () => {
  it("returns null with no readings in the window", () => {
    assert.equal(
      sevenDayWeightAverage([{ date: "2026-02-01", value: 80 }], "2026-03-10"),
      null,
    );
  });

  it("averages daily readings in the last 7 calendar days", () => {
    const avg = sevenDayWeightAverage(
      [
        { date: "2026-03-04", value: 80 },
        { date: "2026-03-05", value: 81 },
        { date: "2026-03-07", value: 79 },
        { date: "2026-03-10", value: 80 },
      ],
      "2026-03-10",
    );
    // window is [03-04, 03-10]; all four count
    assert.ok(avg != null);
    assert.ok(Math.abs(avg! - (80 + 81 + 79 + 80) / 4) < 1e-9);
  });

  it("excludes readings before the 7-day window", () => {
    const avg = sevenDayWeightAverage(
      [
        { date: "2026-03-03", value: 100 }, // day before window start (03-04)
        { date: "2026-03-10", value: 80 },
      ],
      "2026-03-10",
    );
    assert.equal(avg, 80);
  });
});
