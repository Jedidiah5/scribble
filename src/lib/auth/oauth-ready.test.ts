import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { describe, it } from "node:test";

import { probeOAuthProvider } from "./oauth-ready";

async function withServer(
  handler: (req: IncomingMessage, res: ServerResponse) => void,
  run: (url: string) => Promise<void>,
) {
  const server = createServer(handler);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
  }
}

describe("probeOAuthProvider", () => {
  it("returns a friendly message when the provider is disabled", async () => {
    await withServer((_req, res) => {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(
        '{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}',
      );
    }, async (url) => {
      const result = await probeOAuthProvider("google", {
        url,
        anonKey: "anon",
      });
      assert.deepEqual(result, {
        ready: false,
        message: "Google sign-in isn't switched on yet.",
      });
    });
  });

  it("treats a redirect to the provider as ready", async () => {
    await withServer((_req, res) => {
      res.writeHead(302, { location: "https://accounts.google.com/" });
      res.end();
    }, async (url) => {
      const result = await probeOAuthProvider("apple", {
        url,
        anonKey: "anon",
      });
      assert.deepEqual(result, { ready: true });
    });
  });
});
