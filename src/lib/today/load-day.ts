"use client";

import { sumMacros } from "@/lib/food/macros";
import { createClient } from "@/lib/supabase/client";
import { computeDayBurn, type DayBurnResult } from "@/lib/nutrition/day-burn";
import type { TargetMode } from "@/lib/nutrition/targets";
import {
  proteinNudge,
  trainingDayMacros,
  type MacroTargets,
} from "./macros-day";

export type TodaySnapshot = {
  date: string;
  name: string;
  useFor: string;
  targetMode: TargetMode;
  eatBackPct: number;
  heightCm: number | null;
  weightKg: number | null;
  baseTargets: MacroTargets;
  dayTargets: MacroTargets & { isTrainingDay: boolean };
  eaten: { kcal: number; protein: number; carbs: number; fat: number };
  steps: number;
  workoutKcal: number;
  workoutCount: number;
  burn: DayBurnResult;
  nudge: string | null;
};

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function loadTodaySnapshot(
  date = todayISO(),
): Promise<{ ok: true; data: TodaySnapshot } | { ok: false; error: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "display_name, use_for, height_cm, target_mode, eat_back_pct, kcal_target, protein_g, carbs_g, fat_g",
    )
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) return { ok: false, error: profileError.message };

  const [{ data: logs }, { data: stepsRow }, { data: workouts }, { data: weightRow }] =
    await Promise.all([
      supabase
        .from("food_logs")
        .select("kcal, protein, carbs, fat")
        .eq("user_id", user.id)
        .eq("date", date)
        .is("deleted_at", null),
      supabase
        .from("daily_steps")
        .select("steps")
        .eq("user_id", user.id)
        .eq("date", date)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("workouts")
        .select("est_kcal, ended_at")
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .not("ended_at", "is", null)
        .order("ended_at", { ascending: false })
        .limit(20),
      supabase
        .from("body_measurements")
        .select("value")
        .eq("user_id", user.id)
        .eq("kind", "weight")
        .is("deleted_at", null)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const eaten = sumMacros(
    (logs ?? []).map((r) => ({
      kcal: Number(r.kcal),
      protein: Number(r.protein),
      carbs: Number(r.carbs),
      fat: Number(r.fat),
    })),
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
  const weightKg =
    weightRow?.value != null ? Number(weightRow.value) : null;
  const heightCm =
    profile?.height_cm != null ? Number(profile.height_cm) : null;
  const steps = stepsRow?.steps ?? 0;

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
      name: profile?.display_name?.trim() || "friend",
      useFor: profile?.use_for ?? "both",
      targetMode,
      eatBackPct:
        profile?.eat_back_pct != null ? Number(profile.eat_back_pct) : 50,
      heightCm,
      weightKg,
      baseTargets,
      dayTargets,
      eaten,
      steps,
      workoutKcal,
      workoutCount: finished.length,
      burn,
      nudge,
    },
  };
}
