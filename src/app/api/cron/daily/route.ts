import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

const rollupSchema = z.object({
  active_users: z.number().int().min(0),
  food_logs_count: z.number().int().min(0),
  workouts_count: z.number().int().min(0),
});

/**
 * Daily cron: keep Supabase awake + roll metrics into daily_metrics.
 * Protected by CRON_SECRET (Vercel Cron sends Authorization: Bearer …).
 */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const date = todayUTC();

  // Keep-alive: cheap authenticated query against a small table
  const { error: keepAliveError } = await admin
    .from("app_config")
    .select("id")
    .limit(1);

  if (keepAliveError) {
    return NextResponse.json(
      { error: `keep-alive failed: ${keepAliveError.message}` },
      { status: 500 },
    );
  }

  const dayStart = `${date}T00:00:00.000Z`;
  const dayEnd = `${date}T23:59:59.999Z`;

  const [
    { count: foodLogsCount, error: foodErr },
    { count: workoutsCount, error: workoutErr },
    { data: foodUsers, error: foodUsersErr },
    { data: workoutUsers, error: workoutUsersErr },
  ] = await Promise.all([
    admin
      .from("food_logs")
      .select("id", { count: "exact", head: true })
      .eq("date", date)
      .is("deleted_at", null),
    admin
      .from("workouts")
      .select("id", { count: "exact", head: true })
      .gte("ended_at", dayStart)
      .lte("ended_at", dayEnd)
      .is("deleted_at", null),
    admin
      .from("food_logs")
      .select("user_id")
      .eq("date", date)
      .is("deleted_at", null),
    admin
      .from("workouts")
      .select("user_id")
      .gte("ended_at", dayStart)
      .lte("ended_at", dayEnd)
      .is("deleted_at", null),
  ]);

  if (foodErr || workoutErr || foodUsersErr || workoutUsersErr) {
    const msg =
      foodErr?.message ??
      workoutErr?.message ??
      foodUsersErr?.message ??
      workoutUsersErr?.message ??
      "rollup query failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const active = new Set<string>();
  for (const row of foodUsers ?? []) {
    if (row.user_id) active.add(row.user_id);
  }
  for (const row of workoutUsers ?? []) {
    if (row.user_id) active.add(row.user_id);
  }

  const rollup = rollupSchema.parse({
    active_users: active.size,
    food_logs_count: foodLogsCount ?? 0,
    workouts_count: workoutsCount ?? 0,
  });

  const { data: existing } = await admin
    .from("daily_metrics")
    .select("id")
    .eq("date", date)
    .maybeSingle();

  const now = new Date().toISOString();
  if (existing?.id) {
    const { error } = await admin
      .from("daily_metrics")
      .update({
        ...rollup,
        updated_at: now,
        deleted_at: null,
      })
      .eq("id", existing.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await admin.from("daily_metrics").insert({
      id: crypto.randomUUID(),
      date,
      ...rollup,
      props: {},
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({
    ok: true,
    date,
    ...rollup,
  });
}
