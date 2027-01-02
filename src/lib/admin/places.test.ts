import assert from "node:assert/strict";
import { test } from "node:test";

import { groupPlaces } from "./places";

test("adds up states under their country, most people first", () => {
  const { countries, unknown } = groupPlaces([
    { country: "US", region: "TX", people: 1 },
    { country: "NG", region: "LA", people: "4" },
    { country: "NG", region: "FC", people: 2 },
    { country: "NG", region: null, people: 1 },
    { country: null, region: null, people: 3 },
    { country: "GH", region: "AA", people: 1 },
  ]);
  assert.deepEqual(countries.map((row) => [row.name, row.people]), [["Nigeria", 7], ["Ghana", 1], ["United States", 1]]);
  assert.deepEqual(countries[0]!.states, [{ name: "Lagos", people: 4 }, { name: "Abuja", people: 2 }]);
  assert.equal(countries[1]!.states[0]!.name, "AA");
  assert.equal(unknown, 3);
});

test("nobody yet is an empty list", () => {
  assert.deepEqual(groupPlaces(null), { countries: [], unknown: 0 });
});
