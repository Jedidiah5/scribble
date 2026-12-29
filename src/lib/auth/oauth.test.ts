import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  interpretOAuthAuthorizeProbe,
  oauthCallbackUrl,
  oauthNotEnabledMessage,
  oauthReadyQuerySchema,
} from "./oauth";

describe("oauthCallbackUrl", () => {
  it("uses the request origin for production, preview, and localhost", () => {
    assert.equal(
      oauthCallbackUrl("https://getscribble.fit"),
      "https://getscribble.fit/auth/callback",
    );
    assert.equal(
      oauthCallbackUrl("https://scribble-git-dev-jedidiah5.vercel.app"),
      "https://scribble-git-dev-jedidiah5.vercel.app/auth/callback",
    );
    assert.equal(
      oauthCallbackUrl("http://localhost:3000"),
      "http://localhost:3000/auth/callback",
    );
  });

  it("keeps a safe next path and drops open redirects", () => {
    assert.equal(
      oauthCallbackUrl("https://getscribble.fit", "/onboarding"),
      "https://getscribble.fit/auth/callback?next=%2Fonboarding",
    );
    assert.equal(
      oauthCallbackUrl("https://getscribble.fit", "https://evil.example"),
      "https://getscribble.fit/auth/callback",
    );
  });
});

describe("oauthReadyQuerySchema", () => {
  it("accepts google and apple only", () => {
    assert.equal(oauthReadyQuerySchema.safeParse({ provider: "google" }).success, true);
    assert.equal(oauthReadyQuerySchema.safeParse({ provider: "apple" }).success, true);
    assert.equal(oauthReadyQuerySchema.safeParse({ provider: "github" }).success, false);
  });
});

describe("interpretOAuthAuthorizeProbe", () => {
  it("treats a provider redirect as ready", () => {
    assert.deepEqual(interpretOAuthAuthorizeProbe("google", 302, ""), {
      ready: true,
    });
  });

  it("maps the live disabled-provider JSON to a friendly message", () => {
    const body =
      '{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}';
    assert.deepEqual(interpretOAuthAuthorizeProbe("google", 400, body), {
      ready: false,
      message: "Google sign-in isn't switched on yet.",
    });
    assert.deepEqual(interpretOAuthAuthorizeProbe("apple", 400, body), {
      ready: false,
      message: oauthNotEnabledMessage("apple"),
    });
  });

  it("does not block sign-in on an unrelated authorize error", () => {
    assert.deepEqual(
      interpretOAuthAuthorizeProbe(
        "google",
        400,
        '{"msg":"redirect_uri is not allowed"}',
      ),
      { ready: true },
    );
  });
});
