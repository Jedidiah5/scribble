"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { BlobMascot } from "@/components/three/BlobMascot";
import { APPLE_HEALTH_SOURCE } from "@/lib/body/steps-import";
import {
  blobProgressMood,
  dailyProgressRatios,
  DEFAULT_STEPS_GOAL,
} from "@/lib/today/blob-progress";

export function TodayBlobHero({
  kcalEaten,
  kcalTarget,
  proteinEaten,
  proteinTarget,
  steps,
  stepsSource,
  stepsUpdatedAt,
}: {
  kcalEaten: number;
  kcalTarget: number;
  proteinEaten: number;
  proteinTarget: number;
  steps: number;
  stepsSource?: string | null;
  stepsUpdatedAt?: string | null;
}) {
  const ratios = dailyProgressRatios({
    kcalEaten,
    kcalTarget,
    proteinEaten,
    proteinTarget,
    steps,
  });
  const mood = blobProgressMood(ratios);
  const prevHits = useRef(mood.goalsHit);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (mood.goalsHit > prevHits.current) {
      setCelebrate(true);
      const timer = window.setTimeout(() => setCelebrate(false), 1800);
      prevHits.current = mood.goalsHit;
      return () => window.clearTimeout(timer);
    }
    prevHits.current = mood.goalsHit;
  }, [mood.goalsHit]);

  return (
    <div className="rounded-2xl border border-black/[0.08] bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        Daily blob
      </p>
      <div className="mt-3 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <BlobMascot
          happiness={mood.happiness}
          fullness={mood.fullness}
          celebrate={celebrate}
          mode="today"
        />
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
          <div>
            <Stat
              label="Steps"
              value={Math.round(steps)}
              target={DEFAULT_STEPS_GOAL}
              unit=""
            />
            {stepsSource === APPLE_HEALTH_SOURCE && stepsUpdatedAt ? (
              <p className="mt-1 font-sans text-xs text-muted">
                Last synced from Apple Health{" "}
                {new Date(stepsUpdatedAt).toLocaleString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "numeric",
                  month: "short",
                })}
              </p>
            ) : null}
            <Link
              href="/me#apple-health"
              className="mt-1 inline-flex min-h-11 items-center font-sans text-xs font-semibold text-ink underline"
            >
              Sync steps from Apple Health
            </Link>
          </div>
        </dl>
      </div>
      <p className="mt-2 font-sans text-xs text-muted">
        Poke the blob to squish it. Drag sideways to wobble.
      </p>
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
