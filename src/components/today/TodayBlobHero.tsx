"use client";

import { useEffect, useRef, useState } from "react";

import { BlobMascot } from "@/components/three/BlobMascot";
import { CountUp } from "@/components/ui/CountUp";
import { APPLE_HEALTH_SOURCE } from "@/lib/body/steps-import";
import {
  complaint,
  remarkOn,
  thingsToSay,
  type DaySoFar,
  type Remark,
} from "@/lib/mascot/remarks";
import { nextUnsaid, noteSaid, useTone } from "@/lib/mascot/tone";
import { kcalStatus } from "@/lib/nutrition/gaining";
import {
  blobProgressMood,
  dailyProgressRatios,
  DEFAULT_STEPS_GOAL,
} from "@/lib/today/blob-progress";
import { SpeechBubble } from "./SpeechBubble";

/** Let the numbers land before he comments on them. */
const SPEAK_AFTER_MS = 1100;
const BUBBLE_MS = 5500;

type DayFacts = Pick<
  DaySoFar,
  "tracksFood" | "tracksTraining" | "streakDays" | "loggedToday" | "daysSinceWorkout"
>;

export function TodayBlobHero({
  date,
  loadedAt,
  facts,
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
  date: string;
  /** When the numbers last came in. Zero while they are from an earlier visit. */
  loadedAt: number;
  facts: DayFacts;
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

  const tone = useTone();
  const [remark, setRemark] = useState<Remark | null>(null);
  const [talking, setTalking] = useState(false);
  const hush = useRef(0);
  const turn = useRef(0);

  const speak = (next: Remark | null) => {
    if (!next) return;
    window.clearTimeout(hush.current);
    setRemark(next);
    setTalking(true);
    hush.current = window.setTimeout(() => setTalking(false), BUBBLE_MS);
  };

  const things = () =>
    thingsToSay({
      ...facts,
      hour: new Date().getHours(),
      gaining,
      kcalEaten,
      kcalLeft,
      proteinEaten,
      proteinTarget,
      steps,
      stepsGoal: DEFAULT_STEPS_GOAL,
    });

  const onTap = (taps: number, dizzy: boolean) => {
    const annoyed = complaint(taps, dizzy, tone);
    if (annoyed) return speak(annoyed);
    if (taps !== 1) return;
    const options = things();
    const thing = options[turn.current % Math.max(1, options.length)];
    if (thing) speak(remarkOn(thing, tone, Math.floor(turn.current / options.length)));
    turn.current += 1;
  };

  /** He starts the conversation himself, now and then. */
  const pipeUp = () => {
    const now = Date.now();
    const thing = nextUnsaid(things(), date, now);
    if (!thing || tone === "quiet") return;
    noteSaid(thing.topic, date, now);
    speak(remarkOn(thing, tone, new Date(now).getDate()));
  };
  const latestPipeUp = useRef(pipeUp);
  useEffect(() => {
    latestPipeUp.current = pipeUp;
  });
  useEffect(() => {
    if (!loadedAt) return;
    const timer = window.setTimeout(() => latestPipeUp.current(), SPEAK_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [loadedAt]);
  useEffect(() => () => window.clearTimeout(hush.current), []);

  const about = talking ? remark?.topic : null;
  const status = kcalStatus(kcalLeft, gaining);
  const progress =
    kcalAllowance > 0 ? Math.min(1, Math.max(0, kcalEaten / kcalAllowance)) : 0;

  return (
    <div className="surface px-5 pb-2 pt-12">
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
          onTap={onTap}
          className="absolute inset-6"
        />
        <SpeechBubble remark={remark} open={talking} />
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
        <Stat
          label="Eaten"
          value={kcalEaten}
          target={`of ${fmt(kcalAllowance)}`}
          lit={about === "over" || about === "empty" || about === "streak"}
        />
        <Stat
          label="Protein"
          value={proteinEaten}
          target={`of ${fmt(proteinTarget)} g`}
          lit={about === "protein"}
        />
        <Stat
          label="Steps"
          value={steps}
          target={`of ${fmt(DEFAULT_STEPS_GOAL)}`}
          lit={about === "steps"}
        />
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
  lit,
}: {
  label: string;
  value: number;
  target: string;
  /** Scribby is talking about this one. */
  lit: boolean;
}) {
  return (
    <div className="px-1">
      <div
        className={`flex flex-col rounded-2xl py-1.5 transition-colors duration-300 ${lit ? "bg-fill" : ""}`}
      >
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-ink">
        <CountUp value={value} />
        <span className="block text-xs font-normal tracking-normal text-muted">
          {target}
        </span>
      </dd>
      </div>
    </div>
  );
}
