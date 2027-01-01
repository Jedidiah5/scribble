"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb } from "@/lib/db/dexie";
import { randomUUID } from "@/lib/id";
import { ensureLocalExercises, listLocalExercises } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { addShippedExercises } from "./exercises";
import type { PlannedWorkout, WorkoutPlan } from "./plan";
import { readPlan, storePlan, type SavedPlan } from "./plan-store";

const FAILED = "Couldn't save the plan. Check your connection and try again.";

export type SavePlanResult = { ok: true } | { ok: false; error: string };

type Client = NonNullable<ReturnType<typeof tryCreateClient>>;
type NewRoutine = { id: string; workout: PlannedWorkout };

const linesOf = ({ workout }: NewRoutine, ids: Map<string, string>) =>
  workout.exercises.map((exercise, position) => ({
    id: randomUUID(),
    exercise_id: ids.get(exercise.name)!,
    position,
    target_sets: exercise.sets,
    target_reps: exercise.reps,
    rest_s: exercise.rest_s,
  }));

async function exerciseIds(supabase: Client, names: string[]): Promise<Map<string, string>> {
  const find = async () => {
    const { data, error } = await supabase
      .from("exercises")
      .select("id, name")
      .in("name", names)
      .is("owner_id", null)
      .is("deleted_at", null);
    if (error) throw new Error(error.message);
    return new Map((data ?? []).map((row) => [row.name, row.id]));
  };
  const found = await find();
  if (names.every((name) => found.has(name))) return found;
  // Newer exercises reach the server the first time someone needs them.
  await addShippedExercises();
  const now = await find();
  const missing = names.filter((name) => !now.has(name));
  if (missing.length > 0) throw new Error(`Missing exercises: ${missing.join(", ")}`);
  return now;
}

/** Deletes old plan routines. Ones with workouts stay, so history keeps their names. */
async function retire(supabase: Client, userId: string, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("workouts")
    .select("routine_id")
    .eq("user_id", userId)
    .in("routine_id", ids);
  if (error) return ids;
  const used = new Set((data ?? []).map((row) => row.routine_id));
  const unused = ids.filter((id) => !used.has(id));
  if (unused.length === 0) return ids;
  const removed = await supabase.from("routines").delete().in("id", unused);
  return removed.error ? ids : ids.filter((id) => used.has(id));
}

/** Saves each workout as a routine, then lets go of the plan before it. */
export async function savePlan(
  plan: WorkoutPlan,
  choices: Pick<SavedPlan, "answers" | "swaps">,
): Promise<SavePlanResult> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const before = readPlan(user.id);
  const old = before?.week.map((entry) => entry.routineId) ?? [];
  const routines: NewRoutine[] = plan.workouts.map((workout) => ({ id: randomUUID(), workout }));
  const names = [...new Set(plan.workouts.flatMap((w) => w.exercises.map((e) => e.name)))];
  const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
  let retired = before?.retired ?? [];

  try {
    if (supabase) {
      const ids = await exerciseIds(supabase, names);
      const added = await supabase
        .from("routines")
        .insert(routines.map(({ id, workout }) => ({ id, user_id: user.id, name: workout.name })));
      if (added.error) throw new Error(added.error.message);
      const lines = await supabase.from("routine_exercises").insert(
        routines.flatMap((routine) =>
          linesOf(routine, ids).map((line) => ({ ...line, routine_id: routine.id })),
        ),
      );
      if (lines.error) {
        await supabase.from("routines").delete().in("id", routines.map(({ id }) => id));
        throw new Error(lines.error.message);
      }
      retired = [...retired, ...(await retire(supabase, user.id, old))];
    } else {
      await ensureLocalExercises();
      const ids = new Map((await listLocalExercises()).map((e) => [e.name, e.id]));
      if (names.some((name) => !ids.has(name))) throw new Error("Missing exercises on this phone");
      await getDb().localRoutines.bulkPut(
        routines.map((routine) => ({
          id: routine.id,
          userId: user.id,
          name: routine.workout.name,
          lines: linesOf(routine, ids),
        })),
      );
      // Workouts on the phone keep their own copy of the name.
      await getDb().localRoutines.bulkDelete(old);
    }
  } catch (err) {
    console.info("Plan not saved", err);
    return { ok: false, error: FAILED };
  }

  storePlan(user.id, {
    ...choices,
    week: routines.map(({ id, workout }) => ({ day: workout.day, routineId: id })),
    cardioDay: plan.cardioDay,
    retired,
  });
  return { ok: true };
}
