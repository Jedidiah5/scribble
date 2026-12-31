"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  getDb,
  type CachedBodyMeasurement,
  type CachedDailySteps,
  type CachedFoodLog,
  type OutboxEntry,
  type OutboxOp,
  type SyncTable,
} from "./dexie";
import { drainOutbox, isRefusal, type PushResult } from "./outbox-rules";
import { pickNewer } from "./sync-lww";

export { pickNewer } from "./sync-lww";

export type EnqueueInput = {
  userId: string;
  table: SyncTable;
  entityId: string;
  op: OutboxOp;
  payload: Record<string, unknown>;
  updatedAt?: string;
};

/** Queue a write. Replaces any pending outbox row for the same entity. */
export async function enqueue(input: EnqueueInput): Promise<OutboxEntry> {
  const db = getDb();
  const updatedAt = input.updatedAt ?? new Date().toISOString();

  const pending = await db.outbox
    .where("entityId")
    .equals(input.entityId)
    .filter((e) => e.table === input.table && e.userId === input.userId)
    .toArray();
  if (pending.length > 0) {
    await db.outbox.bulkDelete(pending.map((p) => p.id));
  }

  const entry: OutboxEntry = {
    id: randomUUID(),
    userId: input.userId,
    table: input.table,
    entityId: input.entityId,
    op: input.op,
    payload: input.payload,
    updatedAt,
    queuedAt: new Date().toISOString(),
    attempts: 0,
    lastError: null,
  };
  await db.outbox.put(entry);
  return entry;
}

type WriteError = { message: string; code?: string } | null;

const toResult = (error: WriteError): PushResult =>
  error
    ? { ok: false, error: error.message, refused: isRefusal(error.code) }
    : { ok: true };

const CONFLICT_KEY: Record<SyncTable, string> = {
  food_logs: "id",
  body_measurements: "id",
  daily_steps: "user_id,date",
  workouts: "id",
  workout_sets: "id",
};

const FOREIGN_KEY = "23503";
const NOT_ALLOWED = "42501";

async function pushEntry(entry: OutboxEntry): Promise<PushResult> {
  const supabase = tryCreateClient();
  if (!supabase || !canUseRemoteBackend()) {
    return { ok: false, error: "Remote sync unavailable", refused: false };
  }

  if (entry.op === "upsert") {
    const send = async (payload: Record<string, unknown>) =>
      (
        await supabase
          .from(entry.table)
          .upsert(payload as never, { onConflict: CONFLICT_KEY[entry.table] })
      ).error;

    const error = await send(entry.payload);
    const foodId = entry.payload.food_id;
    if (
      error?.code === FOREIGN_KEY &&
      entry.table === "food_logs" &&
      typeof foodId === "string"
    ) {
      // The server does not have this food yet. Add it, then try once more.
      const { ensureServerFood } = await import("@/lib/food/server-catalog");
      const serverId = await ensureServerFood(supabase, foodId).catch(() => null);
      if (serverId) return toResult(await send({ ...entry.payload, food_id: serverId }));
    }
    return toResult(error);
  }

  // Soft delete: payload includes deleted_at + updated_at. The server only lets
  // people see rows that are not deleted, and refuses an update that would hide
  // the row from its owner. Removing it for real is allowed.
  const { error } = await supabase
    .from(entry.table)
    .update(entry.payload as never)
    .eq("id", entry.entityId);
  if (error?.code !== NOT_ALLOWED) return toResult(error);
  return toResult(
    (await supabase.from(entry.table).delete().eq("id", entry.entityId)).error,
  );
}

/**
 * Flush the outbox oldest-first. Safe to call often; no-ops offline.
 * Returns counts for UI / tests.
 */
type FlushResult = { flushed: number; failed: number; remaining: number };

let running: Promise<FlushResult> | null = null;
let again = false;

/** One run at a time, so an older copy of a row can never land after a newer one. */
export async function flushOutbox(): Promise<FlushResult> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    let result: FlushResult;
    do {
      again = false;
      result = await flushOnce();
    } while (again);
    return result;
  })().finally(() => {
    running = null;
  });
  return running;
}

async function flushOnce(): Promise<FlushResult> {
  if (
    (typeof navigator !== "undefined" && !navigator.onLine) ||
    !canUseRemoteBackend()
  ) {
    const remaining = await getDb().outbox.count();
    return { flushed: 0, failed: 0, remaining };
  }

  const db = getDb();
  const entries = await db.outbox.orderBy("queuedAt").toArray();
  const { flushed, failed } = await drainOutbox(
    entries,
    pushEntry,
    async (entry, result) => {
      if (result.ok) {
        justSent.set(entry.entityId, Date.now());
        // A change made while this was sending has its own id, so it stays queued.
        await db.outbox.delete(entry.id);
      } else {
        await db.outbox.update(entry.id, {
          attempts: entry.attempts + 1,
          lastError: result.error,
        });
      }
    },
  );

  const remaining = await db.outbox.count();
  return { flushed, failed, remaining };
}

/** Queue on this phone, then send in the background. Nobody waits for the network. */
export async function enqueueAndFlush(input: EnqueueInput): Promise<OutboxEntry> {
  const queued = await enqueue(input);
  // A failed send stays queued and goes out next time.
  void flushOutbox().catch(() => {});
  return queued;
}

export async function cacheFoodLog(row: CachedFoodLog): Promise<void> {
  const db = getDb();
  const existing = await db.foodLogs.get(row.id);
  await db.foodLogs.put(pickNewer(existing, row));
}

export async function cacheBodyMeasurement(
  row: CachedBodyMeasurement,
): Promise<void> {
  const db = getDb();
  const existing = await db.bodyMeasurements.get(row.id);
  await db.bodyMeasurements.put(pickNewer(existing, row));
}

export async function cacheDailySteps(row: CachedDailySteps): Promise<void> {
  const db = getDb();
  const existing = await db.dailySteps.get(row.id);
  await db.dailySteps.put(pickNewer(existing, row));
}

async function getLastPulled(key: string): Promise<string> {
  const meta = await getDb().syncMeta.get(key);
  return meta?.lastPulledAt ?? "1970-01-01T00:00:00.000Z";
}

async function setLastPulled(key: string, at: string): Promise<void> {
  await getDb().syncMeta.put({ key, lastPulledAt: at });
}

async function pullFoodLogs(userId: string): Promise<number> {
  const supabase = tryCreateClient();
  if (!supabase) return 0;
  const since = await getLastPulled("food_logs");
  const { data, error } = await supabase
    .from("food_logs")
    .select(
      "id, user_id, date, meal, food_id, grams, portion_label, kcal, protein, carbs, fat, updated_at, deleted_at",
    )
    .eq("user_id", userId)
    .gt("updated_at", since)
    .order("updated_at", { ascending: true })
    .limit(500);
  if (error) throw new Error(error.message);
  let maxUpdated = since;
  for (const row of data ?? []) {
    const updatedAt = String(row.updated_at);
    if (updatedAt > maxUpdated) maxUpdated = updatedAt;
    await cacheFoodLog({
      id: row.id,
      userId: row.user_id,
      date: row.date,
      meal: row.meal,
      food_id: row.food_id,
      grams: Number(row.grams),
      portion_label: row.portion_label,
      kcal: Number(row.kcal),
      protein: Number(row.protein),
      carbs: Number(row.carbs),
      fat: Number(row.fat),
      food_name: null,
      food_confidence: null,
      updatedAt,
      deletedAt: row.deleted_at,
    });
  }
  if (maxUpdated > since) await setLastPulled("food_logs", maxUpdated);
  return data?.length ?? 0;
}

async function pullBodyMeasurements(userId: string): Promise<number> {
  const supabase = tryCreateClient();
  if (!supabase) return 0;
  const since = await getLastPulled("body_measurements");
  const { data, error } = await supabase
    .from("body_measurements")
    .select("id, user_id, date, kind, value, updated_at, deleted_at")
    .eq("user_id", userId)
    .gt("updated_at", since)
    .order("updated_at", { ascending: true })
    .limit(500);
  if (error) throw new Error(error.message);
  let maxUpdated = since;
  for (const row of data ?? []) {
    const updatedAt = String(row.updated_at);
    if (updatedAt > maxUpdated) maxUpdated = updatedAt;
    await cacheBodyMeasurement({
      id: row.id,
      userId: row.user_id,
      date: row.date,
      kind: row.kind,
      value: Number(row.value),
      updatedAt,
      deletedAt: row.deleted_at,
    });
  }
  if (maxUpdated > since) await setLastPulled("body_measurements", maxUpdated);
  return data?.length ?? 0;
}

async function pullDailySteps(userId: string): Promise<number> {
  const supabase = tryCreateClient();
  if (!supabase) return 0;
  const since = await getLastPulled("daily_steps");
  const { data, error } = await supabase
    .from("daily_steps")
    .select("id, user_id, date, steps, source, updated_at, deleted_at")
    .eq("user_id", userId)
    .gt("updated_at", since)
    .order("updated_at", { ascending: true })
    .limit(500);
  if (error) throw new Error(error.message);
  let maxUpdated = since;
  for (const row of data ?? []) {
    const updatedAt = String(row.updated_at);
    if (updatedAt > maxUpdated) maxUpdated = updatedAt;
    await cacheDailySteps({
      id: row.id,
      userId: row.user_id,
      date: row.date,
      steps: row.steps,
      source: row.source,
      updatedAt,
      deletedAt: row.deleted_at,
    });
  }
  if (maxUpdated > since) await setLastPulled("daily_steps", maxUpdated);
  return data?.length ?? 0;
}

/** Pull remote rows newer than lastPulledAt; merge LWW into Dexie. */
export async function pullTable(
  table: "food_logs" | "body_measurements" | "daily_steps",
  userId: string,
): Promise<{ pulled: number }> {
  if (
    (typeof navigator !== "undefined" && !navigator.onLine) ||
    !canUseRemoteBackend()
  ) {
    return { pulled: 0 };
  }
  if (table === "food_logs") return { pulled: await pullFoodLogs(userId) };
  if (table === "body_measurements") {
    return { pulled: await pullBodyMeasurements(userId) };
  }
  return { pulled: await pullDailySteps(userId) };
}

export async function syncAll(userId: string): Promise<void> {
  await flushOutbox();
  await pullTable("food_logs", userId);
  await pullTable("body_measurements", userId);
  await pullTable("daily_steps", userId);
}

/**
 * Rows sent a moment ago. A read that set off before the row landed comes back
 * without it, so these still count as pending for a little while.
 */
const justSent = new Map<string, number>();
const JUST_SENT_MS = 10_000;

/** Ids in this table with a change the server may not show yet. */
export async function pendingIds(
  userId: string,
  table: SyncTable,
): Promise<string[]> {
  const entries = await getDb()
    .outbox.filter((entry) => entry.table === table && entry.userId === userId)
    .toArray();
  const now = Date.now();
  for (const [id, at] of justSent) if (now - at > JUST_SENT_MS) justSent.delete(id);
  // Ids are unique across tables, so one from another table finds nothing here.
  return [...new Set([...entries.map((entry) => entry.entityId), ...justSent.keys()])];
}

export async function outboxPendingCount(): Promise<number> {
  return getDb().outbox.count();
}
