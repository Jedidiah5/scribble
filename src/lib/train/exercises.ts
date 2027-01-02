"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import {
  listLocalExercises,
  saveLocalExercise,
} from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { EXERCISE_SEEDS } from "../../../supabase/seed/exercises";
import { customExerciseSchema, type CustomExerciseInput } from "./schemas";
import type { ExerciseSummary, ExerciseType } from "./types";

function mapExercise(row: {
  id: string;
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  type: string;
  owner_id: string | null;
}): ExerciseSummary {
  return {
    id: row.id,
    name: row.name,
    muscle_group: row.muscle_group,
    equipment: row.equipment,
    type: row.type as ExerciseType,
    owner_id: row.owner_id,
  };
}

/** The words of a search, without the marks the database would read as "anything". */
export const searchWords = (query: string) =>
  query.toLowerCase().replace(/[%_\\]/g, " ").split(/\s+/).filter(Boolean);

let adding: Promise<void> | null = null;

/** Ask the server to add the exercises it does not have yet. Once per visit. */
export function addShippedExercises(): Promise<void> {
  adding ??= fetch("/api/exercises/catalog", { method: "POST" }).then((res) => {
    if (!res.ok) throw new Error(`Exercises not added: ${res.status}`);
  });
  adding.catch(() => {
    adding = null;
  });
  return adding;
}

/** Shared + own exercises, optional name and muscle-group filters. */
export async function listExercises(
  query = "",
  muscleGroups?: string[],
): Promise<ExerciseSummary[]> {
  if (!canUseRemoteBackend()) {
    return listLocalExercises(query, muscleGroups);
  }

  const supabase = tryCreateClient();
  if (!supabase) return listLocalExercises(query, muscleGroups);
  const q = query.trim();

  let req = supabase
    .from("exercises")
    .select("id, name, muscle_group, equipment, type, owner_id")
    .is("deleted_at", null)
    .order("name")
    .limit(500);

  if (q.length >= 1) {
    // Any order: "machine chest press" is "Chest Press Machine".
    for (const word of searchWords(q)) req = req.ilike("name", `%${word}%`);
  }
  if (muscleGroups && muscleGroups.length > 0) {
    req = req.in("muscle_group", muscleGroups);
  }

  let { data, error } = await req;
  if (!error && !q && !muscleGroups?.length && !adding) {
    const have = new Set((data ?? []).map((row) => row.name));
    if (EXERCISE_SEEDS.some((seed) => !have.has(seed.name))) {
      try {
        await addShippedExercises();
        ({ data, error } = await req);
      } catch (err) {
        console.info("Some exercises are missing", err);
      }
    }
  }
  if (error) return listLocalExercises(query, muscleGroups);
  const rows = (data ?? []).map(mapExercise);
  if (rows.length === 0) return listLocalExercises(query, muscleGroups);
  return rows;
}

export type SaveExerciseResult =
  | { ok: true; exercise: ExerciseSummary }
  | { ok: false; error: string };

/** Private custom exercise (owner_id = auth user). */
export async function saveCustomExercise(
  raw: CustomExerciseInput,
): Promise<SaveExerciseResult> {
  const parsed = customExerciseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid exercise",
    };
  }

  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const input = parsed.data;
  const id = randomUUID();
  const row = {
    id,
    name: input.name,
    muscle_group: input.muscle_group ?? null,
    equipment: input.equipment ?? null,
    type: input.type,
    owner_id: user.id,
  };
  const exercise = mapExercise(row);
  await saveLocalExercise(exercise);

  if (!canUseRemoteBackend()) {
    return { ok: true, exercise };
  }

  const supabase = tryCreateClient();
  if (!supabase) return { ok: true, exercise };

  const { error } = await supabase.from("exercises").insert(row);
  if (error) return { ok: false, error: error.message };

  return { ok: true, exercise };
}
