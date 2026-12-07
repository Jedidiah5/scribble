/**
 * RLS: user B must not see user A's food_logs.
 * Run: node --env-file=.env.local --test scripts/rls-food-logs.test.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

function loadEnvLocal() {
  const path = resolve(".env.local");
  if (!existsSync(path)) return;
  const raw = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

test("user B cannot read user A's food_logs", async (t) => {
  assert.ok(url && anon && service, "missing Supabase env");

  const admin = createClient(url, service, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listed, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 50,
  });
  assert.ifError(listError);
  const users = listed?.users ?? [];
  assert.ok(users.length >= 2, "need at least two auth users for RLS test");

  const userA = users[0];
  const userB = users.find((u) => u.id !== userA.id);
  assert.ok(userB, "need a second user");

  const foodId = randomUUID();
  const logId = randomUUID();

  const { error: foodError } = await admin.from("foods").insert({
    id: foodId,
    name: "RLS Test Food",
    source: "user",
    owner_id: userA.id,
    kcal_per_100g: 100,
    protein_per_100g: 10,
    carbs_per_100g: 10,
    fat_per_100g: 1,
    confidence: "estimate",
  });
  assert.ifError(foodError);

  t.after(async () => {
    await admin.from("food_logs").delete().eq("id", logId);
    await admin.from("foods").delete().eq("id", foodId);
  });

  const { error: logError } = await admin.from("food_logs").insert({
    id: logId,
    user_id: userA.id,
    date: "2099-01-01",
    meal: "snack",
    food_id: foodId,
    grams: 50,
    kcal: 50,
    protein: 5,
    carbs: 5,
    fat: 0.5,
  });
  assert.ifError(logError);

  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "magiclink",
      email: userB.email,
    });
  assert.ifError(linkError);
  const tokenHash = linkData?.properties?.hashed_token;
  assert.ok(tokenHash, "expected hashed_token for user B");

  const clientB = createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: verifyError } = await clientB.auth.verifyOtp({
    type: "magiclink",
    token_hash: tokenHash,
  });
  assert.ifError(verifyError);

  const { data: rows, error: selectError } = await clientB
    .from("food_logs")
    .select("id, user_id")
    .eq("id", logId);

  assert.ifError(selectError);
  assert.equal(rows?.length ?? 0, 0, "B must not see A's food_log row");

  const { data: ownCheck } = await admin
    .from("food_logs")
    .select("id")
    .eq("id", logId);
  assert.equal(ownCheck?.length, 1, "service role still sees A's row");
});
