"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

import { StepsLog } from "@/components/body/StepsLog";
import {
  loadTodaySnapshot,
  type TodaySnapshot,
} from "@/lib/today/load-day";
import { MacroBars } from "./MacroBars";
import { TodayBlobHero } from "./TodayBlobHero";

export function TodayDashboard() {
  const [data, setData] = useState<TodaySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const searchParams = useSearchParams();
  const router = useRouter();
  const toast =
    searchParams.get("steps") === "updated"
      ? "Steps updated from Apple Health"
      : null;

  useEffect(() => {
    if (searchParams.get("steps") !== "updated") return;
    const timer = window.setTimeout(() => {
      router.replace("/today");
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [router, searchParams]);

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
      className={`rounded-2xl border border-black/[0.08] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] ${
        data.useFor === "food" ? "bg-fill" : "bg-card"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">Food</h2>
        <Link
          href="/food"
          className="min-h-11 inline-flex items-center font-sans text-sm font-semibold text-ink underline"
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
      className={`rounded-2xl border border-black/[0.08] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] ${
        data.useFor === "gym" ? "bg-fill" : "bg-card"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">Train</h2>
        <Link
          href="/train"
          className="min-h-11 inline-flex items-center font-sans text-sm font-semibold text-ink underline"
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
        <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">
          Hey {data.name}
        </h1>
        <p className="mt-1 font-sans text-sm text-muted">
          {data.targetMode === "dynamic"
            ? `Dynamic — earn ${data.eatBackPct}% of estimated burn back.`
            : "Fixed — training is already in your allowance."}
        </p>
      </header>

      <TodayBlobHero
        kcalEaten={eaten.kcal}
        kcalTarget={dayTargets.kcal}
        proteinEaten={eaten.protein}
        proteinTarget={dayTargets.protein}
        steps={data.steps}
        stepsSource={data.stepsSource}
        stepsUpdatedAt={data.stepsUpdatedAt}
      />

      {toast ? (
        <p
          role="status"
          className="rounded-2xl border border-black/[0.08] bg-fill px-3 py-2 font-sans text-sm text-ink"
        >
          {toast}
        </p>
      ) : null}

      <div className="rounded-2xl border border-black/[0.08] bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
          Calories left
        </p>
        <p className="mt-1 font-sans text-5xl font-semibold tracking-tight tabular-nums text-ink">{burn.leftKcal}</p>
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
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-3 text-center font-sans text-sm font-semibold text-card"
        >
          + Log food
        </Link>
        <Link
          href="/train?start=1"
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-black/[0.08] bg-card px-3 text-center font-sans text-sm font-semibold text-ink"
        >
          Start workout
        </Link>
      </div>

      {nudge ? (
        <div className="rounded-2xl border border-black/[0.08] bg-fill p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
          <p className="font-sans text-lg text-ink">{nudge}</p>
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
        className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold disabled:opacity-60"
      >
        {pending ? "Refreshing…" : "Refresh"}
      </button>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
    </section>
  );
}
