import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { friendlyAuthError } from "./errors";
import { parseLocalProfile, parseLocalUserId } from "./local-session";
import { safeNextPath } from "./safe-next";
import { resetPasswordSchema, signUpSchema } from "./schemas";

describe("friendlyAuthError", () => {
  it("maps wrong password", () => {
    assert.equal(
      friendlyAuthError({ message: "Invalid login credentials" }),
      "That email or password is wrong.",
    );
  });

  it("maps already registered", () => {
    assert.equal(
      friendlyAuthError({ message: "User already registered" }),
      "That email already has an account. Sign in instead.",
    );
  });

  it("maps network failures", () => {
    assert.match(
      friendlyAuthError({ message: "Failed to fetch" }),
      /continue on this device/,
    );
  });

  it("maps rate limits", () => {
    assert.match(
      friendlyAuthError({ status: 429, message: "rate limit" }),
      /Too many attempts/,
    );
  });

  it("maps a disabled Google provider", () => {
    assert.equal(
      friendlyAuthError({
        message: "Unsupported provider: provider is not enabled (google)",
      }),
      "Google sign-in isn't switched on yet.",
    );
  });

  it("maps a disabled Apple provider", () => {
    assert.equal(
      friendlyAuthError({
        message: "Unsupported provider: provider is not enabled (apple)",
      }),
      "Apple sign-in isn't switched on yet.",
    );
  });
});

describe("auth schemas", () => {
  it("requires 8 character passwords on sign up", () => {
    const result = signUpSchema.safeParse({
      email: "enesi@example.com",
      password: "short",
      displayName: "Enesi",
    });
    assert.equal(result.success, false);
  });

  it("requires matching reset passwords", () => {
    const result = resetPasswordSchema.safeParse({
      password: "longenough",
      confirmPassword: "different1",
    });
    assert.equal(result.success, false);
  });
});

describe("local session parsing", () => {
  it("accepts a uuid cookie", () => {
    assert.equal(
      parseLocalUserId("2c1b0a9e-4d3c-4b2a-9180-7f6e5d4c3b2a"),
      "2c1b0a9e-4d3c-4b2a-9180-7f6e5d4c3b2a",
    );
  });

  it("rejects junk cookies", () => {
    assert.equal(parseLocalUserId("not-a-user"), null);
  });

  it("reads a profile cookie", () => {
    const profile = parseLocalProfile(
      encodeURIComponent(JSON.stringify({ display_name: "Enesi", kcal_target: 2200 })),
    );
    assert.equal(profile?.display_name, "Enesi");
    assert.equal(profile?.kcal_target, 2200);
  });
});

describe("safeNextPath", () => {
  it("allows relative app paths", () => {
    assert.equal(safeNextPath("/reset-password"), "/reset-password");
  });

  it("blocks open redirects", () => {
    assert.equal(safeNextPath("https://evil.example"), "/today");
    assert.equal(safeNextPath("//evil.example"), "/today");
    assert.equal(safeNextPath("/\\evil.example"), "/today");
    assert.equal(safeNextPath("/\t/evil.example"), "/today");
    assert.equal(safeNextPath("/..//evil.example"), "/today");
    assert.equal(safeNextPath("/food?date=2027-01-01#top"), "/food?date=2027-01-01#top");
  });
});
