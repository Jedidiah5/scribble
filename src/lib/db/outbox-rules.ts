import type { OutboxEntry, SyncTable } from "./dexie";

export type PushResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      /** The database looked at this row and said no. Anything else may work later. */
      refused: boolean;
    };

/** Bad data (22), broken links or rules (23), and row permissions (42501). */
export function isRefusal(code: string | null | undefined): boolean {
  return code === "42501" || /^2[23]...$/.test(code ?? "");
}

/** Sets need their workout on the server first. */
const PARENT: Partial<Record<SyncTable, SyncTable>> = { workout_sets: "workouts" };

/**
 * Send queued writes oldest first. A refused row waits by itself, so it cannot
 * hold up everything saved after it. A lost connection stops the run.
 */
export async function drainOutbox(
  entries: OutboxEntry[],
  push: (entry: OutboxEntry) => Promise<PushResult>,
  settle: (entry: OutboxEntry, result: PushResult) => Promise<void>,
): Promise<{ flushed: number; failed: number }> {
  let flushed = 0;
  let failed = 0;
  const refusedTables = new Set<SyncTable>();

  for (const entry of entries) {
    const parent = PARENT[entry.table];
    if (parent && refusedTables.has(parent)) continue;

    const result = await push(entry);
    await settle(entry, result);
    if (result.ok) {
      flushed += 1;
      continue;
    }
    failed += 1;
    if (!result.refused) break;
    refusedTables.add(entry.table);
  }
  return { flushed, failed };
}

/**
 * Put changes the server does not have yet on top of what it sent, so a save or
 * a delete shows at once even while it waits.
 */
export function overlayPending<T extends { id: string }>(
  rows: T[],
  pending: { id: string; row: T | null }[],
): T[] {
  const changed = new Map(pending.map((change) => [change.id, change.row]));
  const kept = rows.flatMap((row) => {
    if (!changed.has(row.id)) return [row];
    const next = changed.get(row.id);
    changed.delete(row.id);
    return next ? [next] : [];
  });
  return [...kept, ...[...changed.values()].filter((row) => row != null)];
}
