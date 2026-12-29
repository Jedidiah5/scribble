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

async function pushEntry(
  entry: OutboxEntry,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = tryCreateClient();
  if (!supabase || !canUseRemoteBackend()) {
    return { ok: false, error: "Remote sync unavailable" };
  }
  const payload = entry.payload;

  if (entry.op === "upsert") {
    switch (entry.table) {
      case "food_logs": {
        const { error } = await supabase
          .from("food_logs")
          .upsert(payload as never, { onConflict: "id" });
        if (error) return { ok: false, error: error.message };
        return { ok: true };
      }
      case "body_measurements": {
        const { error } = await supabase
          .from("body_measurements")
          .upsert(payload as never, { onConflict: "id" });
        if (error) return { ok: false, error: error.message };
        return { ok: true };
      }
      case "daily_steps": {
        const { error } = await supabase
          .from("daily_steps")
          .upsert(payload as never, { onConflict: "user_id,date" });
        if (error) return { ok: false, error: error.message };
        return { ok: true };
      }
      case "workouts": {
        const { error } = await supabase
          .from("workouts")
          .upsert(payload as never, { onConflict: "id" });
        if (error) return { ok: false, error: error.message };
        return { ok: true };
      }
      case "workout_sets": {
        const { error } = await supabase
          .from("workout_sets")
          .upsert(payload as never, { onConflict: "id" });
        if (error) return { ok: false, error: error.message };
        return { ok: true };
      }
      default:
        return { ok: false, error: "Unknown sync table" };
    }
  }

  // Soft delete: payload should include deleted_at + updated_at
  switch (entry.table) {
    case "food_logs": {
      const { error } = await supabase
        .from("food_logs")
        .update(payload as never)
        .eq("id", entry.entityId)
        .eq("user_id", entry.userId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    case "body_measurements": {
      const { error } = await supabase
        .from("body_measurements")
        .update(payload as never)
        .eq("id", entry.entityId)
        .eq("user_id", entry.userId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    case "daily_steps": {
      const { error } = await supabase
        .from("daily_steps")
        .update(payload as never)
        .eq("id", entry.entityId)
        .eq("user_id", entry.userId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    case "workouts": {
      const { error } = await supabase
        .from("workouts")
        .update(payload as never)
        .eq("id", entry.entityId)
        .eq("user_id", entry.userId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    case "workout_sets": {
      const { error } = await supabase
        .from("workout_sets")
        .update(payload as never)
        .eq("id", entry.entityId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    default:
      return { ok: false, error: "Unknown sync table" };
  }
}

/**
 * Flush the outbox oldest-first. Safe to call often; no-ops offline.
 * Returns counts for UI / tests.
 */
export async function flushOutbox(): Promise<{
  flushed: number;
  failed: number;
  remaining: number;
}> {
  if (
    (typeof navigator !== "undefined" && !navigator.onLine) ||
    !canUseRemoteBackend()
  ) {
    const remaining = await getDb().outbox.count();
    return { flushed: 0, failed: 0, remaining };
  }

  const db = getDb();
  const entries = await db.outbox.orderBy("queuedAt").toArray();
  let flushed = 0;
  let failed = 0;

  for (const entry of entries) {
    const result = await pushEntry(entry);
    if (result.ok) {
      await db.outbox.delete(entry.id);
      flushed += 1;
    } else {
      failed += 1;
      await db.outbox.update(entry.id, {
        attempts: entry.attempts + 1,
        lastError: result.error,
      });
      // Stop on first failure to preserve order for dependent rows
      break;
    }
  }

  const remaining = await db.outbox.count();
  return { flushed, failed, remaining };
}

/** Enqueue then attempt an immediate flush. */
export async function enqueueAndFlush(
  input: EnqueueInput,
): Promise<{ queued: OutboxEntry; flush: Awaited<ReturnType<typeof flushOutbox>> }> {
  const queued = await enqueue(input);
  const flush = await flushOutbox();
  return { queued, flush };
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

export async function outboxPendingCount(): Promise<number> {
  return getDb().outbox.count();
}
