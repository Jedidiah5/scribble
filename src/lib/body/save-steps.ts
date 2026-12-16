"use client";

import { randomUUID } from "@/lib/id";
import { createClient } from "@/lib/supabase/client";
import {
  dailyStepsInputSchema,
  type DailyStepsInput,
} from "./schemas";

export type DailyStepsRow = {
  id: string;
  date: string;
  steps: number;
  source: string | null;
};

export type SaveStepsResult =
  | { ok: true; row: DailyStepsRow }
  | { ok: false; error: string };

/** Upsert today's (or any date's) step count. Unique on (user_id, date). */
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
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const { data: existing } = await supabase
    .from("daily_steps")
    .select("id")
    .eq("user_id", user.id)
    .eq("date", input.date)
    .is("deleted_at", null)
    .maybeSingle();

  const id = input.id ?? existing?.id ?? randomUUID();
  const row = {
    id,
    user_id: user.id,
    date: input.date,
    steps: input.steps,
    source: input.source ?? "manual",
    updated_at: new Date().toISOString(),
    deleted_at: null,
  };

  const { error } = await supabase.from("daily_steps").upsert(row, {
    onConflict: "id",
  });
  if (error) return { ok: false, error: error.message };

  return {
    ok: true,
    row: {
      id,
      date: input.date,
      steps: input.steps,
      source: row.source,
    },
  };
}

export async function fetchStepsForDate(
  date: string,
): Promise<
  { ok: true; row: DailyStepsRow | null } | { ok: false; error: string }
> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const { data, error } = await supabase
    .from("daily_steps")
    .select("id, date, steps, source")
    .eq("user_id", user.id)
    .eq("date", date)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: true, row: null };

  return {
    ok: true,
    row: {
      id: data.id,
      date: data.date,
      steps: data.steps,
      source: data.source,
    },
  };
}
