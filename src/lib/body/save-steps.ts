"use client";

import { getDb } from "@/lib/db/dexie";
import { cacheDailySteps, enqueueAndFlush, pendingIds } from "@/lib/db/sync";
import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  dailyStepsInputSchema,
  type DailyStepsInput,
} from "./schemas";
import { overwriteDailySteps } from "./steps-import";

export type DailyStepsRow = {
  id: string;
  date: string;
  steps: number;
  source: string | null;
  updatedAt: string;
};

export type SaveStepsResult =
  | { ok: true; row: DailyStepsRow }
  | { ok: false; error: string };

/** Upsert steps via Dexie outbox. Unique on (user_id, date) remotely. */
export async function saveSteps(
  raw: DailyStepsInput,
): Promise<SaveStepsResult> {
  const parsed = dailyStepsInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid steps",
    };
  }

  const input = parsed.data;
  const steps = overwriteDailySteps(null, input.steps);
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  let existingId: string | undefined = input.id;
  if (!existingId) {
    const cached = await getDb()
      .dailySteps.where({ userId: user.id, date: input.date })
      .filter((r) => r.deletedAt == null)
      .first();
    existingId = cached?.id;
  }
  if (!existingId && canUseRemoteBackend() && navigator.onLine) {
    const supabase = tryCreateClient();
    if (supabase) {
      const { data: existing } = await supabase
        .from("daily_steps")
        .select("id")
        .eq("user_id", user.id)
        .eq("date", input.date)
        .is("deleted_at", null)
        .maybeSingle();
      existingId = existing?.id;
    }
  }

  const id = existingId ?? randomUUID();
  const updatedAt = new Date().toISOString();
  const source = input.source ?? "manual";
  const row = {
    id,
    user_id: user.id,
    date: input.date,
    steps,
    source,
    updated_at: updatedAt,
    deleted_at: null,
  };

  await cacheDailySteps({
    id,
    userId: user.id,
    date: input.date,
    steps,
    source,
    updatedAt,
    deletedAt: null,
  });

  await enqueueAndFlush({
    userId: user.id,
    table: "daily_steps",
    entityId: id,
    op: "upsert",
    payload: row,
    updatedAt,
  });

  return {
    ok: true,
    row: {
      id,
      date: input.date,
      steps,
      source,
      updatedAt,
    },
  };
}

export async function fetchStepsForDate(
  date: string,
): Promise<
  { ok: true; row: DailyStepsRow | null } | { ok: false; error: string }
> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  if (
    user.mode === "local" ||
    !canUseRemoteBackend() ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  ) {
    const cached = await getDb()
      .dailySteps.where({ userId: user.id, date })
      .filter((r) => r.deletedAt == null)
      .first();
    if (!cached) return { ok: true, row: null };
    return {
      ok: true,
      row: {
        id: cached.id,
        date: cached.date,
        steps: cached.steps,
        source: cached.source,
        updatedAt: cached.updatedAt,
      },
    };
  }

  // A count saved here but not sent yet is newer than the server's.
  const waiting = (
    await getDb().dailySteps.bulkGet(await pendingIds(user.id, "daily_steps"))
  ).find((row) => row?.date === date && row.deletedAt == null);
  if (waiting) {
    const { id, steps, source, updatedAt } = waiting;
    return { ok: true, row: { id, date, steps, source, updatedAt } };
  }

  const supabase = tryCreateClient();
  if (!supabase) return { ok: true, row: null };

  const { data, error } = await supabase
    .from("daily_steps")
    .select("id, date, steps, source, updated_at")
    .eq("user_id", user.id)
    .eq("date", date)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: true, row: null };

  await cacheDailySteps({
    id: data.id,
    userId: user.id,
    date: data.date,
    steps: data.steps,
    source: data.source,
    updatedAt: String(data.updated_at ?? new Date().toISOString()),
    deletedAt: null,
  });

  return {
    ok: true,
    row: {
      id: data.id,
      date: data.date,
      steps: data.steps,
      source: data.source,
      updatedAt: String(data.updated_at ?? new Date().toISOString()),
    },
  };
}
