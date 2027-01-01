import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

/**
 * Daily cron: keep Supabase awake.
 * Admin totals are computed live from the source tables, so this route
 * no longer writes a daily_metrics rollup.
 * Protected by CRON_SECRET (Vercel Cron sends Authorization: Bearer …).
 */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Keep-alive: cheap authenticated query against a small table
  const { error: keepAliveError } = await admin
    .from("app_config")
    .select("id")
    .limit(1);

  if (keepAliveError) {
    console.error("Keep-alive failed", keepAliveError.message);
    return NextResponse.json({ error: "keep-alive failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
