"use client";

import { randomUUID } from "@/lib/id";
import { createClient } from "@/lib/supabase/client";
import { PPL_ROUTINE_SEEDS } from "./ppl-seed";
import type { ExerciseType, RoutineSummary } from "./types";

/** User routines with exercise lines, ordered. */
export async function listRoutines(): Promise<RoutineSummary[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: routines, error } = await supabase
    .from("routines")
    .select("id, name")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("name");

  if (error) throw new Error(error.message);
  if (!routines?.length) return [];

  const ids = routines.map((r) => r.id);
  const { data: lines, error: linesError } = await supabase
    .from("routine_exercises")
    .select(
      "id, routine_id, exercise_id, position, target_sets, target_reps, rest_s, exercises ( name, muscle_group, type )",
    )
    .in("routine_id", ids)
    .is("deleted_at", null)
    .order("position");

  if (linesError) throw new Error(linesError.message);

  return routines.map((routine) => ({
    id: routine.id,
    name: routine.name,
    lines: (lines ?? [])
      .filter((l) => l.routine_id === routine.id)
      .map((l) => {
        const ex = l.exercises;
        const nested =
          ex && !Array.isArray(ex)
            ? {
                name: (ex as { name: string }).name,
                muscle_group: (ex as { muscle_group: string | null }).muscle_group,
                type: (ex as { type: string }).type as ExerciseType,
              }
            : null;
        return {
          id: l.id,
          exercise_id: l.exercise_id,
          position: l.position,
          target_sets: l.target_sets,
          target_reps: l.target_reps,
          rest_s: l.rest_s,
          exercises: nested,
        };
      }),
  }));
}

export type InstallPplResult =
  | { ok: true; created: number }
  | { ok: false; error: string };

/**
 * Copy starter Push/Pull/Legs onto the signed-in user from shared exercises.
 * Skips a template name that already exists for the user.
 */
export async function installStarterPpl(): Promise<InstallPplResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const names = [
    ...new Set(
      PPL_ROUTINE_SEEDS.flatMap((r) => r.lines.map((l) => l.exerciseName)),
    ),
  ];

  const { data: exercises, error: exError } = await supabase
    .from("exercises")
    .select("id, name")
    .in("name", names)
    .is("owner_id", null)
    .is("deleted_at", null);

  if (exError) return { ok: false, error: exError.message };

  const byName = new Map((exercises ?? []).map((e) => [e.name, e.id]));
  const missing = names.filter((n) => !byName.has(n));
  if (missing.length > 0) {
    return {
      ok: false,
      error: `Missing shared exercises (run seed:exercises): ${missing.slice(0, 5).join(", ")}`,
    };
  }

  const { data: existing, error: existError } = await supabase
    .from("routines")
    .select("name")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .in(
      "name",
      PPL_ROUTINE_SEEDS.map((r) => r.name),
    );

  if (existError) return { ok: false, error: existError.message };
  const have = new Set((existing ?? []).map((r) => r.name));

  let created = 0;
  for (const seed of PPL_ROUTINE_SEEDS) {
    if (have.has(seed.name)) continue;

    const routineId = randomUUID();
    const { error: rError } = await supabase.from("routines").insert({
      id: routineId,
      user_id: user.id,
      name: seed.name,
    });
    if (rError) return { ok: false, error: rError.message };

    const rows = seed.lines.map((line, index) => ({
      id: randomUUID(),
      routine_id: routineId,
      exercise_id: byName.get(line.exerciseName)!,
      position: index,
      target_sets: line.target_sets,
      target_reps: line.target_reps,
      rest_s: line.rest_s,
    }));

    const { error: linesError } = await supabase
      .from("routine_exercises")
      .insert(rows);
    if (linesError) return { ok: false, error: linesError.message };
    created += 1;
  }

  return { ok: true, created };
}
