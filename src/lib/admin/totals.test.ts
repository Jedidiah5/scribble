import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  adminLiveTotalsResponseSchema,
  parseAdminLiveTotals,
} from "./totals";

const sample = {
  total_signups: 5,
  signups_today: 1,
  active_users_today: 1,
  active_users_7d: 1,
  total_food_logs: 7,
  food_logs_today: 7,
  total_workouts: 0,
  workouts_today: 0,
};

describe("parseAdminLiveTotals", () => {
  it("reads a single RPC row", () => {
    assert.deepEqual(parseAdminLiveTotals(sample), sample);
  });

  it("reads the first row when PostgREST returns an array", () => {
    assert.deepEqual(parseAdminLiveTotals([sample]), sample);
  });

  it("coerces numeric strings from Postgres bigint", () => {
    assert.equal(
      parseAdminLiveTotals({ ...sample, total_food_logs: "7" }).total_food_logs,
      7,
    );
  });

  it("rejects a missing count", () => {
    const rest = {
      signups_today: sample.signups_today,
      active_users_today: sample.active_users_today,
      active_users_7d: sample.active_users_7d,
      total_food_logs: sample.total_food_logs,
      food_logs_today: sample.food_logs_today,
      total_workouts: sample.total_workouts,
      workouts_today: sample.workouts_today,
    };
    assert.throws(() => parseAdminLiveTotals(rest));
  });
});

describe("adminLiveTotalsResponseSchema", () => {
  it("requires an updated_at timestamp", () => {
    assert.throws(() => adminLiveTotalsResponseSchema.parse(sample));
    assert.equal(
      adminLiveTotalsResponseSchema.parse({
        ...sample,
        updated_at: "2026-12-30T17:00:00.000Z",
      }).updated_at,
      "2026-12-30T17:00:00.000Z",
    );
  });
});
