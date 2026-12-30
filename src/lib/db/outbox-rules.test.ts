import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { OutboxEntry, SyncTable } from "./dexie";
import { drainOutbox, isRefusal, overlayPending, type PushResult } from "./outbox-rules";

const entry = (id: string, table: SyncTable = "food_logs") =>
  ({ id, table, entityId: id }) as OutboxEntry;
const refused: PushResult = { ok: false, error: "no", refused: true };
const offline: PushResult = { ok: false, error: "offline", refused: false };

async function run(entries: OutboxEntry[], answers: Record<string, PushResult>) {
  const sent: string[] = [];
  const result = await drainOutbox(
    entries,
    async (item) => {
      sent.push(item.id);
      return answers[item.id] ?? { ok: true };
    },
    async () => {},
  );
  return { sent, ...result };
}

describe("drainOutbox", () => {
  it("sends what comes after a refused row", async () => {
    const result = await run(
      [entry("deleted-log"), entry("doughnut"), entry("steps", "daily_steps")],
      { "deleted-log": refused },
    );
    assert.deepEqual(result.sent, ["deleted-log", "doughnut", "steps"]);
    assert.equal(result.flushed, 2);
    assert.equal(result.failed, 1);
  });

  it("stops when the connection is lost", async () => {
    const result = await run([entry("a"), entry("b")], { a: offline });
    assert.deepEqual(result.sent, ["a"]);
  });

  it("holds back sets when a workout was refused", async () => {
    const result = await run(
      [entry("w", "workouts"), entry("s", "workout_sets"), entry("log")],
      { w: refused },
    );
    assert.deepEqual(result.sent, ["w", "log"]);
  });
});

describe("isRefusal", () => {
  it("tells a refused row from a lost connection", () => {
    for (const code of ["42501", "23503", "23505", "22P02"]) assert.ok(isRefusal(code), code);
    for (const code of ["", undefined, null, "PGRST301", "57014"]) assert.ok(!isRefusal(code));
  });
});

describe("overlayPending", () => {
  it("shows new and changed rows, and hides deleted ones", () => {
    const rows = [
      { id: "a", n: 1 },
      { id: "b", n: 2 },
      { id: "c", n: 3 },
    ];
    const shown = overlayPending(rows, [
      { id: "b", row: { id: "b", n: 20 } },
      { id: "c", row: null },
      { id: "d", row: { id: "d", n: 4 } },
      { id: "gone", row: null },
    ]);
    assert.deepEqual(shown, [
      { id: "a", n: 1 },
      { id: "b", n: 20 },
      { id: "d", n: 4 },
    ]);
  });
});
