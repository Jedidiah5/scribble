import assert from "node:assert/strict";
import { createServer } from "node:http";
import { describe, it } from "node:test";

import {
  fetchWithTimeout,
  isSupabaseReachable,
  resetSupabaseReachabilityCache,
} from "../supabase/config";

describe("fetchWithTimeout", () => {
  it("aborts a hung request", async () => {
    const server = createServer(() => {
      // Accept the request and never respond.
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const started = Date.now();
    await assert.rejects(() =>
      fetchWithTimeout(200)(`http://127.0.0.1:${address.port}/hang`),
    );
    const elapsed = Date.now() - started;
    server.close();
    assert.ok(elapsed < 1500, `hung fetch took ${elapsed}ms`);
  });
});

describe("isSupabaseReachable", () => {
  it("returns false quickly when the host hangs", async () => {
    resetSupabaseReachabilityCache();
    const server = createServer(() => {
      // Hang until the probe abort fires.
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const started = Date.now();
    const ok = await isSupabaseReachable({
      url: `http://127.0.0.1:${address.port}`,
      anonKey: "anon",
    });
    const elapsed = Date.now() - started;
    server.close();
    assert.equal(ok, false);
    assert.ok(elapsed < 2500, `probe took ${elapsed}ms`);
  });

  it("returns true when health responds", async () => {
    resetSupabaseReachabilityCache();
    const server = createServer((_req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end("{}");
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const ok = await isSupabaseReachable({
      url: `http://127.0.0.1:${address.port}`,
      anonKey: "anon",
    });
    server.close();
    assert.equal(ok, true);
  });
});
