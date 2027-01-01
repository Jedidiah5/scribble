import { NextResponse } from "next/server";

import { getServerAppUser } from "@/lib/auth/app-user-server";
import { ingestFoodSchema } from "@/lib/food/ingest-schema";
import { FoodNumbersWrong, keepScannedFood, toFood } from "@/lib/food/keep-scanned";
import { callerKey, overLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

/**
 * Keep a scanned product. What everyone sees comes from Open Food Facts, looked
 * up here. Numbers typed by a person are saved for that person only.
 */
export async function POST(request: Request) {
  const user = await getServerAppUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.mode === "local") {
    console.info("Food ingest skipped: Local Mode");
    return NextResponse.json(
      { error: "Couldn't save that food on the server." },
      { status: 503 },
    );
  }

  if (overLimit(`ingest:${callerKey(request, user)}`, 30)) {
    return NextResponse.json({ error: "Too many at once. Try again in a minute." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ingestFoodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const input = parsed.data;
  try {
    const { row, created } = await keepScannedFood(createAdminClient(), user.id, input);
    return NextResponse.json({ food: toFood(row), created });
  } catch (err) {
    if (err instanceof FoodNumbersWrong) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("Food ingest failed", err);
    return NextResponse.json({ error: "Couldn't save that food on the server." }, { status: 503 });
  }
}
