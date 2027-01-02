import assert from "node:assert/strict";
import { test } from "node:test";

import { countryFromClock } from "./country";

test("guesses the country from the phone's clock", () => {
  assert.equal(countryFromClock("Africa/Lagos"), "NG");
  assert.equal(countryFromClock("Europe/London"), "UK");
  assert.equal(countryFromClock("America/Chicago"), "US");
  assert.equal(countryFromClock("America/Indiana/Knox"), "US");
  assert.equal(countryFromClock("America/Toronto"), "CA");
});

test("does not call every American city the United States", () => {
  assert.equal(countryFromClock("America/Sao_Paulo"), "OTHER");
  assert.equal(countryFromClock("America/Mexico_City"), "OTHER");
  assert.equal(countryFromClock("Africa/Kampala"), "OTHER");
  assert.equal(countryFromClock(undefined), "OTHER");
});
