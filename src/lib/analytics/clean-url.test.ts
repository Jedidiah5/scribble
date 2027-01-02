import assert from "node:assert/strict";
import { test } from "node:test";

import { cleanUrl } from "./clean-url";

const site = "https://getscribble.fit";

test("keeps the page and drops searches and dates", () => {
  assert.equal(cleanUrl(`${site}/food?q=egusi&date=2027-01-02`), `${site}/food`);
  assert.equal(cleanUrl(`${site}/login#access_token=secret`), `${site}/login`);
  assert.equal(cleanUrl(`${site}/`), `${site}/`);
});

test("leaves out sign-in steps and admin", () => {
  assert.equal(cleanUrl(`${site}/auth/callback?code=secret`), null);
  assert.equal(cleanUrl(`${site}/admin`), null);
  assert.equal(cleanUrl(`${site}/authors`), `${site}/authors`);
});
