import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  GOOGLE_CLIENT_ID,
  createGoogleNonce,
  getGoogleClientId,
  googleButtonWidth,
  hashGoogleNonce,
} from "./google-identity";

describe("getGoogleClientId", () => {
  it("uses the committed web client ID when no override is set", () => {
    assert.equal(getGoogleClientId(""), GOOGLE_CLIENT_ID);
    assert.equal(getGoogleClientId("   "), GOOGLE_CLIENT_ID);
  });

  it("uses a public override when one is set", () => {
    assert.equal(
      getGoogleClientId("override.apps.googleusercontent.com"),
      "override.apps.googleusercontent.com",
    );
  });
});

describe("hashGoogleNonce", () => {
  it("returns the lowercase SHA-256 hex digest Supabase compares", async () => {
    assert.equal(
      await hashGoogleNonce("nonce"),
      "78377b525757b494427f89014f97d79928f3938d14eb51e20fb5dec9834eb304",
    );
  });
});

describe("createGoogleNonce", () => {
  it("returns a raw nonce and its hash", async () => {
    const first = await createGoogleNonce();
    const second = await createGoogleNonce();
    assert.equal(first.hashedNonce, await hashGoogleNonce(first.nonce));
    assert.notEqual(first.nonce, second.nonce);
    assert.match(first.hashedNonce, /^[0-9a-f]{64}$/);
  });
});

describe("googleButtonWidth", () => {
  it("keeps the GIS button inside Google's 200 to 400 px range", () => {
    assert.equal(googleButtonWidth(318.4), 318);
    assert.equal(googleButtonWidth(120), 200);
    assert.equal(googleButtonWidth(480), 400);
    assert.equal(googleButtonWidth(Number.NaN), 320);
  });
});
