import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pickNewer } from "./sync-lww";

describe("pickNewer", () => {
  it("prefers the remote row when it is newer (LWW)", () => {
    const local = { updatedAt: "2026-03-01T10:00:00.000Z", value: 1 };
    const remote = { updatedAt: "2026-03-01T11:00:00.000Z", value: 2 };
    assert.equal(pickNewer(local, remote).value, 2);
  });

  it("keeps local when remote is older", () => {
    const local = { updatedAt: "2026-03-01T12:00:00.000Z", value: 1 };
    const remote = { updatedAt: "2026-03-01T11:00:00.000Z", value: 2 };
    assert.equal(pickNewer(local, remote).value, 1);
  });

  it("uses remote when local is missing", () => {
    const remote = { updatedAt: "2026-03-01T11:00:00.000Z", value: 2 };
    assert.equal(pickNewer(undefined, remote).value, 2);
  });
});
