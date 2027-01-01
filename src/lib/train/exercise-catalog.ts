import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";

/** The same id every time, so two people adding one at once cannot make two. */
export function exerciseId(name: string): string {
  const hex = createHash("sha256").update(`scribble-exercise:${name}`).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

export async function addMissingExercises(admin: SupabaseClient<Database>): Promise<number> {
  const { data, error } = await admin.from("exercises").select("name").is("owner_id", null);
  if (error) throw new Error(error.message);
  const have = new Set((data ?? []).map((row) => row.name));
  const missing = EXERCISE_SEEDS.filter((seed) => !have.has(seed.name));
  if (missing.length === 0) return 0;
  const added = await admin.from("exercises").upsert(
    missing.map((seed) => ({ id: exerciseId(seed.name), ...seed, owner_id: null })),
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (added.error) throw new Error(added.error.message);
  return missing.length;
}
