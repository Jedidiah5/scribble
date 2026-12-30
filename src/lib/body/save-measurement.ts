"use client";

import { getDb } from "@/lib/db/dexie";
import { overlayPending } from "@/lib/db/outbox-rules";
import { cacheBodyMeasurement, enqueueAndFlush, pendingIds } from "@/lib/db/sync";
import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import {
  readLocalProfile,
  writeLocalProfile,
} from "@/lib/auth/local-session-client";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import { sevenDayWeightAverage } from "./average";
import {
  bodyMeasurementInputSchema,
  type BodyMeasurementInput,
} from "./schemas";
import type { BodyMeasurement, MeasurementKind } from "./types";

export type SaveMeasurementResult =
  | { ok: true; measurement: BodyMeasurement }
  | { ok: false; error: string };

/** Insert or update a body measurement via Dexie outbox. */
export async function saveMeasurement(
  raw: BodyMeasurementInput,
): Promise<SaveMeasurementResult> {
  const parsed = bodyMeasurementInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid measurement",
    };
  }

  const input = parsed.data;
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const id = input.id ?? randomUUID();
  const updatedAt = new Date().toISOString();
  const row = {
    id,
    user_id: user.id,
    date: input.date,
    kind: input.kind,
    value: input.value,
    updated_at: updatedAt,
    deleted_at: null,
  };

  await cacheBodyMeasurement({
    id,
    userId: user.id,
    date: input.date,
    kind: input.kind,
    value: input.value,
    updatedAt,
    deletedAt: null,
  });

  await enqueueAndFlush({
    userId: user.id,
    table: "body_measurements",
    entityId: id,
    op: "upsert",
    payload: row,
    updatedAt,
  });

  if (user.mode === "local" && input.kind === "weight") {
    const profile = await readLocalProfile();
    await writeLocalProfile({ ...profile, latest_weight_kg: input.value });
  }

  return {
    ok: true,
    measurement: {
      id,
      date: input.date,
      kind: input.kind as MeasurementKind,
      value: input.value,
    },
  };
}

export async function softDeleteMeasurement(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const updatedAt = new Date().toISOString();
  const cached = await getDb().bodyMeasurements.get(id);
  if (cached) {
    await cacheBodyMeasurement({
      ...cached,
      updatedAt,
      deletedAt: updatedAt,
    });
  }

  await enqueueAndFlush({
    userId: user.id,
    table: "body_measurements",
    entityId: id,
    op: "delete",
    payload: { deleted_at: updatedAt, updated_at: updatedAt },
    updatedAt,
  });

  return { ok: true };
}

export async function fetchMeasurements(opts?: {
  kind?: MeasurementKind;
  since?: string;
  limit?: number;
}): Promise<
  { ok: true; rows: BodyMeasurement[] } | { ok: false; error: string }
> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  if (
    user.mode === "local" ||
    !canUseRemoteBackend() ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  ) {
    let rows = await getDb()
      .bodyMeasurements.where("userId")
      .equals(user.id)
      .filter((r) => r.deletedAt == null)
      .toArray();
    if (opts?.kind) rows = rows.filter((r) => r.kind === opts.kind);
    if (opts?.since) rows = rows.filter((r) => r.date >= opts.since!);
    rows.sort((a, b) => a.date.localeCompare(b.date));
    if (opts?.limit) rows = rows.slice(0, opts.limit);
    return {
      ok: true,
      rows: rows.map((r) => ({
        id: r.id,
        date: r.date,
        kind: r.kind as MeasurementKind,
        value: r.value,
      })),
    };
  }

  const supabase = tryCreateClient();
  if (!supabase) {
    return { ok: false, error: "Scribble's server is not connected." };
  }

  let q = supabase
    .from("body_measurements")
    .select("id, date, kind, value, updated_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("date", { ascending: true })
    .order("created_at", { ascending: true });

  if (opts?.kind) q = q.eq("kind", opts.kind);
  if (opts?.since) q = q.gte("date", opts.since);
  if (opts?.limit) q = q.limit(opts.limit);

  const { data, error } = await q;
  if (error) return { ok: false, error: error.message };

  for (const r of data ?? []) {
    await cacheBodyMeasurement({
      id: r.id,
      userId: user.id,
      date: r.date,
      kind: r.kind,
      value: Number(r.value),
      updatedAt: String(r.updated_at ?? new Date().toISOString()),
      deletedAt: null,
    });
  }

  const ids = await pendingIds(user.id, "body_measurements");
  const unsent = (await getDb().bodyMeasurements.bulkGet(ids)).flatMap((r) => {
    if (!r) return [];
    const wanted =
      r.deletedAt == null &&
      (!opts?.kind || r.kind === opts.kind) &&
      (!opts?.since || r.date >= opts.since);
    const { id, date, value } = r;
    return [{ id, row: wanted ? { id, date, kind: r.kind as MeasurementKind, value } : null }];
  });
  const rows = overlayPending(
    (data ?? []).map((r) => ({
      id: r.id,
      date: r.date,
      kind: r.kind as MeasurementKind,
      value: Number(r.value),
    })),
    unsent,
  );
  return { ok: true, rows: rows.sort((a, b) => a.date.localeCompare(b.date)) };
}

/** Latest weight and 7-day average as of a date (default today). */
export async function fetchWeightSummary(asOfDate: string): Promise<
  | {
      ok: true;
      latest: BodyMeasurement | null;
      average7d: number | null;
    }
  | { ok: false; error: string }
> {
  const since = (() => {
    const [y, m, d] = asOfDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y!, m! - 1, d!));
    dt.setUTCDate(dt.getUTCDate() - 6);
    return dt.toISOString().slice(0, 10);
  })();

  const result = await fetchMeasurements({ kind: "weight", since });
  if (!result.ok) return result;

  const rows = result.rows.filter((r) => r.date <= asOfDate);
  const latest = rows.length > 0 ? rows[rows.length - 1]! : null;
  const average7d = sevenDayWeightAverage(rows, asOfDate);

  return { ok: true, latest, average7d };
}
