"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";

import { StepsLog } from "@/components/body/StepsLog";
import {
  loadTodaySnapshot,
  type TodaySnapshot,
} from "@/lib/today/load-day";
import { MacroBars } from "./MacroBars";

export function TodayDashboard() {
  const [data, setData] = useState<TodaySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reload = useCallback(() => {
    startTransition(async () => {
      const result = await loadTodaySnapshot();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setData(result.data);
    });
  }, []);

  useEffect(() => {
    let alive = true;
    loadTodaySnapshot().then((result) => {
      if (!alive) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setData(result.data);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!data && !error) {
    return <p className="font-sans text-sm text-muted">Loading today…</p>;
  }

  if (error && !data) {
    return <p className="font-sans text-sm text-tomato">{error}</p>;
  }

  if (!data) return null;

  const { burn, dayTargets, eaten, nudge } = data;
  const foodFirst = data.useFor !== "gym";

  const foodBlock = (
    <div
      key="food"
      className={`rounded-sm border-[1.5px] border-ink p-5 shadow-[3px_3px_0_0_var(--ink)] ${
        data.useFor === "food" ? "bg-kraft/40" : "bg-card"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl text-ink">Food</h2>
        <Link
          href="/food"
          className="min-h-11 inline-flex items-center font-sans text-sm font-semibold text-pen underline"
        >
          Diary
        </Link>
      </div>
      <p className="mt-1 font-sans text-sm text-muted">
        {Math.round(eaten.kcal)} kcal logged
        {dayTargets.isTrainingDay ? " · training-day carbs" : ""}
      </p>
      <div className="mt-4">
        <MacroBars eaten={eaten} targets={dayTargets} />
      </div>
    </div>
  );

  const trainBlock = (
    <div
      key="train"
      className={`rounded-sm border-[1.5px] border-ink p-5 shadow-[3px_3px_0_0_var(--ink)] ${
        data.useFor === "gym" ? "bg-kraft/40" : "bg-card"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl text-ink">Train</h2>
        <Link
          href="/train"
          className="min-h-11 inline-flex items-center font-sans text-sm font-semibold text-pen underline"
        >
          Log
        </Link>
      </div>
      <p className="mt-2 font-sans text-sm text-muted">
        {data.workoutCount > 0
          ? `${data.workoutCount} session${data.workoutCount === 1 ? "" : "s"} · est. ${burn.workoutKcalEst} kcal burned`
          : "No session finished today. Burn figures are estimates."}
      </p>
    </div>
  );

  return (
    <section className="flex flex-1 flex-col gap-4">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Today
        </p>
        <h1 className="mt-1 font-hand text-4xl font-bold text-ink">
          Hey {data.name}
        </h1>
        <p className="mt-1 font-sans text-sm text-muted">
          {data.targetMode === "dynamic"
            ? `Dynamic — earn ${data.eatBackPct}% of estimated burn back.`
            : "Fixed — training is already in your allowance."}
        </p>
      </header>

      <div className="rounded-sm border-[1.5px] border-ink bg-card p-5 shadow-[3px_3px_0_0_var(--ink)]">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
          Calories left
        </p>
        <p className="mt-1 font-display text-5xl text-ink">{burn.leftKcal}</p>
        <p className="mt-2 font-sans text-sm text-muted">
          In {burn.inKcal} · allowance {burn.allowanceKcal}
          {burn.earnedKcal > 0 ? ` (+${burn.earnedKcal} earned)` : ""}
        </p>
        <p className="mt-1 font-sans text-xs text-muted">
          Out est. {burn.outKcalEst}
          {burn.stepsKcalEst > 0 || burn.workoutKcalEst > 0
            ? ` (steps ${burn.stepsKcalEst} + train ${burn.workoutKcalEst})`
            : ""}
          {" · "}
          {data.targetMode === "fixed"
            ? "out does not change your target"
            : "no double counting — only the eat-back % is added"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/food?log=1"
          className="inline-flex min-h-12 items-center justify-center rounded-sm border-[1.5px] border-ink bg-ink px-3 text-center font-sans text-sm font-semibold text-card shadow-[3px_3px_0_0_var(--ink)]"
        >
          + Log food
        </Link>
        <Link
          href="/train?start=1"
          className="inline-flex min-h-12 items-center justify-center rounded-sm border-[1.5px] border-ink bg-tomato px-3 text-center font-sans text-sm font-semibold text-card shadow-[3px_3px_0_0_var(--ink)]"
        >
          Start workout
        </Link>
      </div>

      {nudge ? (
        <div className="rotate-[-0.5deg] rounded-sm border-[1.5px] border-ink bg-note p-4 shadow-[2px_2px_0_0_var(--ink)]">
          <p className="font-hand text-xl text-ink">{nudge}</p>
        </div>
      ) : null}

      {foodFirst ? [foodBlock, trainBlock] : [trainBlock, foodBlock]}

      <StepsLog
        weightKg={data.weightKg}
        heightCm={data.heightCm}
        date={data.date}
        onSaved={reload}
      />

      <button
        type="button"
        onClick={reload}
        disabled={pending}
        className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold disabled:opacity-60"
      >
        {pending ? "Refreshing…" : "Refresh"}
      </button>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
    </section>
  );
}
