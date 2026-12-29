import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isAuthEntryPath,
  isProtectedPath,
  isPublicLegalPath,
} from "./routes";

describe("isPublicLegalPath", () => {
  it("treats privacy and terms as public", () => {
    assert.equal(isPublicLegalPath("/privacy"), true);
    assert.equal(isPublicLegalPath("/terms"), true);
    assert.equal(isPublicLegalPath("/privacy/"), true);
    assert.equal(isPublicLegalPath("/login"), false);
    assert.equal(isPublicLegalPath("/today"), false);
  });
});

describe("isProtectedPath", () => {
  it("keeps app routes behind sign-in", () => {
    assert.equal(isProtectedPath("/today"), true);
    assert.equal(isProtectedPath("/food/search"), true);
    assert.equal(isProtectedPath("/me"), true);
  });

  it("leaves legal pages and login public", () => {
    assert.equal(isProtectedPath("/privacy"), false);
    assert.equal(isProtectedPath("/terms"), false);
    assert.equal(isProtectedPath("/login"), false);
    assert.equal(isProtectedPath("/about"), false);
  });
});

describe("isAuthEntryPath", () => {
  it("matches login, signup, and invite links", () => {
    assert.equal(isAuthEntryPath("/login"), true);
    assert.equal(isAuthEntryPath("/signup"), true);
    assert.equal(isAuthEntryPath("/invite/abc"), true);
    assert.equal(isAuthEntryPath("/privacy"), false);
    assert.equal(isAuthEntryPath("/terms"), false);
  });
});
