"use client";

import { ProgressRings } from "@/components/three/ProgressRings";
import {
  dailyRingRatios,
  DEFAULT_STEPS_GOAL,
} from "@/lib/today/progress-rings";

export function TodayRingsHero({
  kcalEaten,
  kcalTarget,
  proteinEaten,
  proteinTarget,
  steps,
}: {
  kcalEaten: number;
  kcalTarget: number;
  proteinEaten: number;
  proteinTarget: number;
  steps: number;
}) {
  const ratios = dailyRingRatios({
    kcalEaten,
    kcalTarget,
    proteinEaten,
    proteinTarget,
    steps,
  });

  return (
    <div className="rounded-2xl border border-black/[0.08] bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        Daily rings
      </p>
      <div className="mt-3 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <ProgressRings ratios={ratios} />
        <dl className="grid grid-cols-3 gap-2 sm:grid-cols-1">
          <Stat
            label="Calories"
            value={Math.round(kcalEaten)}
            target={Math.round(kcalTarget)}
            unit="kcal"
          />
          <Stat
            label="Protein"
            value={Math.round(proteinEaten)}
            target={Math.round(proteinTarget)}
            unit="g"
          />
          <Stat
            label="Steps"
            value={Math.round(steps)}
            target={DEFAULT_STEPS_GOAL}
            unit=""
          />
        </dl>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  target,
  unit,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
}) {
  return (
    <div>
      <dt className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-nowrap font-sans text-lg font-semibold tracking-tight tabular-nums text-ink sm:text-xl">
        {value}
        {target > 0 ? (
          <span className="text-xs font-medium text-muted sm:text-sm">
            {" "}
            / {target}
            {unit ? ` ${unit}` : ""}
          </span>
        ) : unit ? (
          <span className="text-xs font-medium text-muted sm:text-sm"> {unit}</span>
        ) : null}
      </dd>
    </div>
  );
}
