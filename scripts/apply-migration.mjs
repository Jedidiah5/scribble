/**
 * Apply a SQL migration file via Supabase Management API.
 * Usage: node --env-file=.env.local scripts/apply-migration.mjs <path> <name>
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "node:path";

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

const file = process.argv[2];
const name = process.argv[3] || "migration";
if (!file) {
  console.error("Usage: node scripts/apply-migration.mjs <sql-path> <name>");
  process.exit(1);
}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const ref = url.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
if (!token || !ref) {
  console.error("Need SUPABASE_ACCESS_TOKEN and NEXT_PUBLIC_SUPABASE_URL");
  process.exit(1);
}

const query = readFileSync(resolve(file), "utf8");
const res = await fetch(
  `https://api.supabase.com/v1/projects/${ref}/database/migrations`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, name }),
  },
);

const text = await res.text();
console.log(`STATUS=${res.status}`);
if (!res.ok) {
  console.error(text.slice(0, 2000));
  process.exit(1);
}
console.log(`Applied ${name}`);
