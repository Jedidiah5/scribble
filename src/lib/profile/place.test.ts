import assert from "node:assert/strict";
import { test } from "node:test";

import { placeOf } from "./place";

test("the state comes from the connection when the country agrees", () => {
  assert.deepEqual(placeOf("US", { country: "US", region: "TX" }), { country: "US", region: "TX" });
  assert.deepEqual(placeOf("UK", { country: "GB", region: "ENG" }), { country: "GB", region: "ENG" });
});

test("someone travelling still counts where they live", () => {
  assert.deepEqual(placeOf("NG", { country: "GB", region: "ENG" }), { country: "NG", region: null });
});

test("somewhere else uses the connection, and nothing odd gets through", () => {
  assert.deepEqual(placeOf("OTHER", { country: "gh", region: "AA" }), { country: "GH", region: "AA" });
  assert.deepEqual(placeOf("OTHER", { country: "<b>", region: "1;drop" }), { country: null, region: null });
  assert.deepEqual(placeOf("CA", { country: "CA", region: "<x>" }), { country: "CA", region: null });
});
