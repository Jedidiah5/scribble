import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AuthInvalidJwtError, AuthRetryableFetchError } from "@supabase/supabase-js";

import { checkSession } from "./session-check";

const client = (getClaims: () => Promise<unknown>) =>
  ({ auth: { getClaims } }) as unknown as Parameters<typeof checkSession>[0];

describe("checkSession", () => {
  it("reads the user from a verified token", async () => {
    const result = await checkSession(
      client(async () => ({ data: { claims: { sub: "u1" } }, error: null })),
    );
    assert.deepEqual(result, { status: "in", userId: "u1" });
  });

  it("is signed out with no session or a bad token", async () => {
    const none = await checkSession(client(async () => ({ data: null, error: null })));
    const bad = await checkSession(
      client(async () => ({ data: null, error: new AuthInvalidJwtError("bad") })),
    );
    assert.equal(none.status, "out");
    assert.equal(bad.status, "out");
  });

  it("does not call a slow auth server signed out", async () => {
    const slow = await checkSession(
      client(async () => ({ data: null, error: new AuthRetryableFetchError("slow", 0) })),
    );
    const thrown = await checkSession(
      client(async () => {
        throw new Error("aborted");
      }),
    );
    assert.equal(slow.status, "unknown");
    const hung = await checkSession(client(() => new Promise(() => {})), 20);
    assert.equal(thrown.status, "unknown");
    assert.equal(hung.status, "unknown");
  });
});
