"use client";

import { randomUUID } from "@/lib/id";
import { createClient } from "@/lib/supabase/client";
import { sevenDayWeightAverage } from "./average";
import {
  bodyMeasurementInputSchema,
  type BodyMeasurementInput,
} from "./schemas";
import type { BodyMeasurement, MeasurementKind } from "./types";

export type SaveMeasurementResult =
  | { ok: true; measurement: BodyMeasurement }
  | { ok: false; error: string };

/** Insert or update a body measurement. Single write entry until M17 outbox. */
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
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const id = input.id ?? randomUUID();
  const row = {
    id,
    user_id: user.id,
    date: input.date,
    kind: input.kind,
    value: input.value,
    updated_at: new Date().toISOString(),
    deleted_at: null,
  };

  const { error } = await supabase.from("body_measurements").upsert(row, {
    onConflict: "id",
  });
  if (error) return { ok: false, error: error.message };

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
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const { error } = await supabase
    .from("body_measurements")
    .update({
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchMeasurements(opts?: {
  kind?: MeasurementKind;
  since?: string;
  limit?: number;
}): Promise<
  { ok: true; rows: BodyMeasurement[] } | { ok: false; error: string }
> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  let q = supabase
    .from("body_measurements")
    .select("id, date, kind, value")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("date", { ascending: true })
    .order("created_at", { ascending: true });

  if (opts?.kind) q = q.eq("kind", opts.kind);
  if (opts?.since) q = q.gte("date", opts.since);
  if (opts?.limit) q = q.limit(opts.limit);

  const { data, error } = await q;
  if (error) return { ok: false, error: error.message };

  return {
    ok: true,
    rows: (data ?? []).map((r) => ({
      id: r.id,
      date: r.date,
      kind: r.kind as MeasurementKind,
      value: Number(r.value),
    })),
  };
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
