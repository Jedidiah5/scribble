import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  const raw = readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "");
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

const queries = ["iyan", "egusi", "baked beans"];

for (const q of queries) {
  const { data, error } = await sb
    .from("foods")
    .select("name, source, source_ref, aliases, kcal_per_100g")
    .or(`name.ilike.%${q}%,aliases.cs.{"${q}"}`)
    .is("deleted_at", null)
    .limit(8);

  console.log("---", q, error ? error.message : `hits=${data?.length ?? 0}`);
  for (const r of data ?? []) {
    console.log(
      `  [${r.source}:${r.source_ref}] ${r.name.slice(0, 70)} · ${r.kcal_per_100g} kcal · aliases=${(r.aliases ?? []).slice(0, 5).join(", ")}`,
    );
  }
}
