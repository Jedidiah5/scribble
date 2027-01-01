"use client";

import { LAST_DAY_KEY } from "@/lib/auth/local-session";
import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { readLocalProfile } from "@/lib/auth/local-session-client";
import { getDb } from "@/lib/db/dexie";
import { overlayPending } from "@/lib/db/outbox-rules";
import { pendingIds } from "@/lib/db/sync";
import { sumMacros } from "@/lib/food/macros";
import { tryCreateClient } from "@/lib/supabase/client";
import { computeDayBurn, type DayBurnResult } from "@/lib/nutrition/day-burn";
import { weeklyWeightChange } from "@/lib/nutrition/gaining";
import { cappedPaceKgWeek, PACE_KG_WEEK, type TargetMode } from "@/lib/nutrition/targets";
import { loadLocalStreak, loadRemoteStreak } from "./load-streak";
import type { Streak } from "./streak";
import {
  proteinNudge,
  trainingDayMacros,
  type MacroTargets,
} from "./macros-day";

export type TodaySnapshot = {
  date: string;
  name: string;
  useFor: string;
  goal: string | null;
  units: string;
  paceKgWeek: number;
  /** Null until there is at least a week of weigh-ins. */
  weeklyChangeKg: number | null;
  targetMode: TargetMode;
  eatBackPct: number;
  heightCm: number | null;
  weightKg: number | null;
  baseTargets: MacroTargets;
  dayTargets: MacroTargets & { isTrainingDay: boolean };
  eaten: { kcal: number; protein: number; carbs: number; fat: number };
  steps: number;
  stepsSource: string | null;
  stepsUpdatedAt: string | null;
  workoutKcal: number;
  workoutCount: number;
  burn: DayBurnResult;
  nudge: string | null;
  /** Null when no workout has been finished yet. */
  daysSinceWorkout?: number | null;
  /** Missing when it could not be worked out. */
  streak?: Streak | null;
};

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const RECENT_WEIGH_INS = 30;

/** The pace the calorie target was worked out from. */
function plannedPace(saved: number | string | null | undefined, weightKg: number | null) {
  const pace = Number(saved) || PACE_KG_WEEK.steady;
  return weightKg ? cappedPaceKgWeek(weightKg, pace) : pace;
}

function daysSince(endedAt: string | null | undefined, today: string): number | null {
  if (!endedAt) return null;
  const midnight = new Date(`${today}T00:00:00`).getTime();
  const that = new Date(endedAt).setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((midnight - that) / 86_400_000));
}


/** The day as this phone last saw it, so opening the app does not wait for the server. */
export async function readLastSnapshot(
  date = todayISO(),
): Promise<TodaySnapshot | null> {
  const user = await getAppUser();
  if (!user) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_DAY_KEY) ?? "null") as {
      userId: string;
      data: TodaySnapshot;
    } | null;
    return saved?.userId === user.id && saved.data.date === date
      ? saved.data
      : null;
  } catch {
    return null;
  }
}

function rememberSnapshot(userId: string, data: TodaySnapshot) {
  try {
    localStorage.setItem(LAST_DAY_KEY, JSON.stringify({ userId, data }));
  } catch {
    // Storage full or blocked: the day still loads from the server.
  }
}

export async function loadTodaySnapshot(
  date = todayISO(),
): Promise<{ ok: true; data: TodaySnapshot } | { ok: false; error: string }> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  if (user.mode === "local" || !canUseRemoteBackend()) {
    return loadTodayFromLocal(user.id, date);
  }

  try {
    const result = await loadTodayFromRemote(user.id, date);
    if (result.ok) rememberSnapshot(user.id, result.data);
    return result;
  } catch {
    return loadTodayFromLocal(user.id, date);
  }
}

/** Food and steps saved on this phone that the server does not have yet. */
async function loadUnsent(userId: string, date: string) {
  const db = getDb();
  const [logIds, stepIds] = await Promise.all([
    pendingIds(userId, "food_logs"),
    pendingIds(userId, "daily_steps"),
  ]);
  const [logs, steps] = await Promise.all([
    db.foodLogs.bulkGet(logIds),
    db.dailySteps.bulkGet(stepIds),
  ]);
  return {
    logs: logs.flatMap((row) =>
      row
        ? [{ id: row.id, row: row.deletedAt == null && row.date === date ? row : null }]
        : [],
    ),
    steps: steps.find((row) => row?.date === date && row.deletedAt == null) ?? null,
  };
}

async function loadTodayFromRemote(
  userId: string,
  date: string,
): Promise<{ ok: true; data: TodaySnapshot } | { ok: false; error: string }> {
  const supabase = tryCreateClient();
  if (!supabase) return loadTodayFromLocal(userId, date);

  const [
    { data: profile, error: profileError },
    { data: logs },
    { data: stepsRow },
    { data: workouts },
    { data: weights },
    streak,
  ] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "display_name, use_for, goal, units, pace_kg_week, height_cm, target_mode, eat_back_pct, kcal_target, protein_g, carbs_g, fat_g",
        )
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("food_logs")
        .select("id, kcal, protein, carbs, fat")
        .eq("user_id", userId)
        .eq("date", date)
        .is("deleted_at", null),
      supabase
        .from("daily_steps")
        .select("steps, source, updated_at")
        .eq("user_id", userId)
        .eq("date", date)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("workouts")
        .select("est_kcal, ended_at")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .not("ended_at", "is", null)
        .order("ended_at", { ascending: false })
        .limit(20),
      supabase
        .from("body_measurements")
        .select("date, value")
        .eq("user_id", userId)
        .eq("kind", "weight")
        .is("deleted_at", null)
        .order("date", { ascending: false })
        .limit(RECENT_WEIGH_INS),
      // The rest of the day is still worth showing without it.
      loadRemoteStreak(supabase, userId, date).catch(() => null),
    ]);

  if (profileError) return { ok: false, error: profileError.message };
  const unsent = await loadUnsent(userId, date);

  const eaten = sumMacros(
    overlayPending(
      (logs ?? []).map((r) => ({
        id: r.id,
        kcal: Number(r.kcal),
        protein: Number(r.protein),
        carbs: Number(r.carbs),
        fat: Number(r.fat),
      })),
      unsent.logs,
    ),
  );

  const finished = (workouts ?? []).filter((w) => {
    if (!w.ended_at) return false;
    const local = new Date(w.ended_at);
    const y = local.getFullYear();
    const m = String(local.getMonth() + 1).padStart(2, "0");
    const d = String(local.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}` === date;
  });
  const workoutKcal = finished.reduce(
    (acc, w) => acc + (w.est_kcal != null ? Number(w.est_kcal) : 0),
    0,
  );
  const isTrainingDay = finished.length > 0;

  const baseTargets: MacroTargets = {
    kcal: profile?.kcal_target != null ? Number(profile.kcal_target) : 0,
    protein: profile?.protein_g != null ? Number(profile.protein_g) : 0,
    carbs: profile?.carbs_g != null ? Number(profile.carbs_g) : 0,
    fat: profile?.fat_g != null ? Number(profile.fat_g) : 0,
  };

  const dayTargets = trainingDayMacros(baseTargets, isTrainingDay);
  const targetMode = (profile?.target_mode ?? "fixed") as TargetMode;
  const weighIns = (weights ?? []).map((w) => ({ date: w.date, kg: Number(w.value) }));
  const weightKg = weighIns[0]?.kg ?? null;
  const heightCm =
    profile?.height_cm != null ? Number(profile.height_cm) : null;
  const steps = unsent.steps?.steps ?? stepsRow?.steps ?? 0;

  const burn = computeDayBurn({
    targetMode,
    eatBackPct: profile?.eat_back_pct != null ? Number(profile.eat_back_pct) : 50,
    kcalTarget: dayTargets.kcal,
    foodKcal: eaten.kcal,
    steps,
    weightKg,
    heightCm,
    workoutKcal,
  });

  const nudge = proteinNudge({
    isTrainingDay,
    proteinEaten: eaten.protein,
    proteinTarget: dayTargets.protein,
  });

  return {
    ok: true,
    data: {
      date,
      daysSinceWorkout: daysSince(workouts?.[0]?.ended_at, date),
      name: profile?.display_name?.trim() || "friend",
      useFor: profile?.use_for ?? "both",
      goal: profile?.goal ?? null,
      units: profile?.units ?? "metric",
      paceKgWeek: plannedPace(profile?.pace_kg_week, weightKg),
      weeklyChangeKg: weeklyWeightChange(weighIns, date),
      targetMode,
      eatBackPct:
        profile?.eat_back_pct != null ? Number(profile.eat_back_pct) : 50,
      heightCm,
      weightKg,
      baseTargets,
      dayTargets,
      eaten,
      steps,
      stepsSource: (unsent.steps ?? stepsRow)?.source ?? null,
      stepsUpdatedAt: unsent.steps
        ? unsent.steps.updatedAt
        : stepsRow?.updated_at != null ? String(stepsRow.updated_at) : null,
      workoutKcal,
      workoutCount: finished.length,
      burn,
      nudge,
      streak,
    },
  };
}

async function loadTodayFromLocal(
  userId: string,
  date: string,
): Promise<{ ok: true; data: TodaySnapshot } | { ok: false; error: string }> {
  const profile = await readLocalProfile();
  const db = getDb();
  const logs = await db.foodLogs
    .where({ userId, date })
    .filter((r) => r.deletedAt == null)
    .toArray();
  const stepsRow = await db.dailySteps
    .where({ userId, date })
    .filter((r) => r.deletedAt == null)
    .first();
  const weights = await db.bodyMeasurements
    .where("userId")
    .equals(userId)
    .filter((r) => r.deletedAt == null && r.kind === "weight")
    .toArray();
  weights.sort((a, b) => a.date.localeCompare(b.date));
  const workouts = await db.localWorkouts
    .where("userId")
    .equals(userId)
    .toArray();

  const eaten = sumMacros(
    logs.map((r) => ({
      kcal: r.kcal,
      protein: r.protein,
      carbs: r.carbs,
      fat: r.fat,
    })),
  );

  const finished = workouts.filter((w) => w.endedAt.slice(0, 10) === date);
  const workoutKcal = finished.reduce((acc, w) => acc + (w.estKcal ?? 0), 0);
  const isTrainingDay = finished.length > 0;
  const baseTargets: MacroTargets = {
    kcal: profile.kcal_target ?? 0,
    protein: profile.protein_g ?? 0,
    carbs: profile.carbs_g ?? 0,
    fat: profile.fat_g ?? 0,
  };
  const dayTargets = trainingDayMacros(baseTargets, isTrainingDay);
  const weightKg =
    weights.length > 0
      ? weights[weights.length - 1]!.value
      : profile.latest_weight_kg;
  const steps = stepsRow?.steps ?? 0;
  const burn = computeDayBurn({
    targetMode: profile.target_mode,
    eatBackPct: profile.eat_back_pct,
    kcalTarget: dayTargets.kcal,
    foodKcal: eaten.kcal,
    steps,
    weightKg,
    heightCm: profile.height_cm,
    workoutKcal,
  });

  return {
    ok: true,
    data: {
      date,
      daysSinceWorkout: daysSince(
        workouts.map((w) => w.endedAt).sort().at(-1),
        date,
      ),
      name: profile.display_name?.trim() || "friend",
      useFor: profile.use_for ?? "both",
      goal: profile.goal,
      units: profile.units ?? "metric",
      paceKgWeek: plannedPace(profile.pace_kg_week, weightKg),
      weeklyChangeKg: weeklyWeightChange(
        weights.map((w) => ({ date: w.date, kg: w.value })),
        date,
      ),
      targetMode: profile.target_mode,
      eatBackPct: profile.eat_back_pct,
      heightCm: profile.height_cm,
      weightKg,
      baseTargets,
      dayTargets,
      eaten,
      steps,
      stepsSource: stepsRow?.source ?? null,
      stepsUpdatedAt: stepsRow?.updatedAt ?? null,
      workoutKcal,
      workoutCount: finished.length,
      burn,
      nudge: proteinNudge({
        isTrainingDay,
        proteinEaten: eaten.protein,
        proteinTarget: dayTargets.protein,
      }),
      streak: await loadLocalStreak(userId, date),
    },
  };
}
