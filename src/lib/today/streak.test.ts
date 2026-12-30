import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeStreak, shiftDay, streakNote } from "./streak";

// A Wednesday.
const TODAY = "2026-12-30";
/** Days ago → dates. */
const days = (...ago: number[]) => new Set(ago.map((n) => shiftDay(TODAY, -n)));

describe("computeStreak", () => {
  it("counts days in a row, with today", () => {
    assert.equal(computeStreak(days(0, 1, 2), TODAY).current, 3);
  });

  it("keeps the run until today ends", () => {
    const streak = computeStreak(days(1, 2, 3), TODAY);
    assert.equal(streak.current, 3);
    assert.equal(streak.repair, null);
    assert.match(streakNote(streak), /keep it going/);
  });

  it("drops to zero after a missed day, and says how to get it back", () => {
    const streak = computeStreak(days(2, 3, 4, 5), TODAY);
    assert.equal(streak.current, 0);
    assert.deepEqual(streak.repair, { date: "2026-12-29", days: 5 });
    assert.match(streakNote(streak), /5-day streak back/);
  });

  it("comes back once the missed day is logged", () => {
    const missed = computeStreak(days(0, 2, 3, 4), TODAY);
    assert.equal(missed.current, 1);
    assert.equal(missed.repair?.days, 5);
    assert.equal(computeStreak(days(0, 1, 2, 3, 4), TODAY).current, missed.repair?.days);
  });

  it("does not offer to rescue a single day, or a gap of two", () => {
    assert.equal(computeStreak(days(2), TODAY).repair, null);
    assert.equal(computeStreak(days(3, 4, 5), TODAY).repair, null);
  });

  it("starts at zero, and ignores food planned for later", () => {
    assert.equal(computeStreak(days(), TODAY).current, 0);
    const planned = computeStreak(days(-1, -2), TODAY);
    assert.equal(planned.current, 0);
    assert.equal(planned.week[3]?.state, "ahead");
  });

  it("shows the week from Monday to Sunday", () => {
    const { week } = computeStreak(days(0, 2), TODAY);
    assert.deepEqual(
      week.map((day) => day.state),
      ["logged", "missed", "logged", "ahead", "ahead", "ahead", "ahead"],
    );
    assert.equal(computeStreak(days(), "2027-01-03").week[0]?.date, "2026-12-28");
  });

  it("crosses month ends and clock changes", () => {
    const run = Array.from({ length: 40 }, (_, i) => shiftDay("2027-04-05", -i));
    assert.equal(computeStreak(new Set(run), "2027-04-05").current, 40);
  });
});
