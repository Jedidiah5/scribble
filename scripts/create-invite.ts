/**
 * Create an invite code.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/create-invite.ts
 *   npx tsx --env-file=.env.local scripts/create-invite.ts --code friend-01 --days 14
 *   npx tsx --env-file=.env.local scripts/create-invite.ts --created-by <user-uuid>
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */

import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

function randomCode(): string {
  return randomBytes(5).toString("hex"); // 10 hex chars
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
    process.exit(1);
  }

  const code = argValue("--code") ?? randomCode();
  const daysRaw = argValue("--days");
  const createdBy = argValue("--created-by") ?? null;
  const days = daysRaw ? Number(daysRaw) : 30;

  if (Number.isNaN(days) || days <= 0) {
    console.error("--days must be a positive number");
    process.exit(1);
  }

  const expiresAt = new Date();
  expiresAt.setUTCDate(expiresAt.getUTCDate() + days);

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin
    .from("invites")
    .insert({
      code,
      created_by: createdBy,
      expires_at: expiresAt.toISOString(),
    })
    .select("id, code, expires_at")
    .single();

  if (error) {
    console.error("Failed to create invite:", error.message);
    process.exit(1);
  }

  console.log("Invite created:");
  console.log(`  code:    ${data.code}`);
  console.log(`  expires: ${data.expires_at}`);
  console.log(`  path:    /invite/${data.code}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
