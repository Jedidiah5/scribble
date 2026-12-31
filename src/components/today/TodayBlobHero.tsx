"use client";

import { useEffect, useRef, useState } from "react";

import { BlobMascot } from "@/components/three/BlobMascot";
import { CountUp } from "@/components/ui/CountUp";
import { APPLE_HEALTH_SOURCE } from "@/lib/body/steps-import";
import { kcalStatus } from "@/lib/nutrition/gaining";
import {
  blobProgressMood,
  dailyProgressRatios,
  DEFAULT_STEPS_GOAL,
} from "@/lib/today/blob-progress";

export function TodayBlobHero({
  gaining,
  kcalLeft,
  kcalAllowance,
  caption,
  kcalEaten,
  kcalTarget,
  proteinEaten,
  proteinTarget,
  steps,
  stepsSource,
  stepsUpdatedAt,
}: {
  gaining: boolean;
  kcalLeft: number;
  kcalAllowance: number;
  caption: string;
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

  const status = kcalStatus(kcalLeft, gaining);
  const progress =
    kcalAllowance > 0 ? Math.min(1, Math.max(0, kcalEaten / kcalAllowance)) : 0;

  return (
    <div className="surface px-5 pb-2 pt-7">
      <div className="relative mx-auto size-52">
        <svg
          viewBox="0 0 208 208"
          className="pointer-events-none absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="104"
            cy="104"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--fill)"
            strokeWidth="13"
          />
          <circle
            className="ring-fill"
            cx="104"
            cy="104"
            r={RING_RADIUS}
            fill="none"
            stroke={status.warn ? "var(--tomato)" : "var(--ink)"}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
            opacity={progress > 0 ? 1 : 0}
          />
        </svg>
        <BlobMascot
          happiness={mood.happiness}
          celebrate={celebrate}
          mode="today"
          className="absolute inset-6"
        />
      </div>

      <div className="mt-5 text-center">
        <p className="text-6xl font-bold leading-none tracking-[-0.05em] tabular-nums text-ink">
          <CountUp value={Math.abs(kcalLeft)} />
        </p>
        <p
          className={`mt-2 text-[17px] font-semibold ${status.warn ? "text-tomato" : "text-ink"}`}
        >
          {status.label}
        </p>
        <p className="mt-0.5 text-sm text-muted">{caption}</p>
      </div>

      <dl className="mt-6 grid grid-cols-3 divide-x divide-line border-t border-line py-4 text-center">
        <Stat label="Eaten" value={kcalEaten} target={`of ${fmt(kcalAllowance)}`} />
        <Stat label="Protein" value={proteinEaten} target={`of ${fmt(proteinTarget)} g`} />
        <Stat label="Steps" value={steps} target={`of ${fmt(DEFAULT_STEPS_GOAL)}`} />
      </dl>

      {stepsSource === APPLE_HEALTH_SOURCE && stepsUpdatedAt ? (
        <p className="pb-3 text-center text-xs text-muted">
          Steps synced from Apple Health{" "}
          {new Date(stepsUpdatedAt).toLocaleString([], {
            hour: "2-digit",
            minute: "2-digit",
            day: "numeric",
            month: "short",
          })}
        </p>
      ) : null}
    </div>
  );
}

const RING_RADIUS = 96;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const fmt = (value: number) => Math.round(value).toLocaleString("en-GB");

function Stat({
  label,
  value,
  target,
}: {
  label: string;
  value: number;
  target: string;
}) {
  return (
    <div className="flex flex-col px-1">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-ink">
        <CountUp value={value} />
        <span className="block text-xs font-normal tracking-normal text-muted">
          {target}
        </span>
      </dd>
    </div>
  );
}
