"use client";

import { BlobMascot } from "@/components/three/BlobMascot";
import { coachLine } from "@/lib/mascot/coach-lines";
import { useTone } from "@/lib/mascot/tone";
import { WEEKDAYS } from "@/lib/train/plan";
import { skipPlans } from "@/lib/train/plan-store";
import type { RoutineSummary } from "@/lib/train/types";
import { WeekStrip } from "./WeekStrip";
import { Chevron, marksFor, PrimaryButton, Says } from "./WorkoutPlanner";

type Planned = { day: number; routine: RoutineSummary };

const count = (routine: RoutineSummary) =>
  `${routine.lines.length} exercise${routine.lines.length === 1 ? "" : "s"}`;

/** Monday is 0. */
const weekday = (date = new Date()) => (date.getDay() + 6) % 7;

/** For someone with no workouts yet. */
export function PlanOffer({ onPlan }: { onPlan: () => void }) {
  const line = coachLine("offer", useTone());
  return (
    <div className="surface flex flex-col gap-3 px-5 pb-3 pt-6">
      <Says line={line} size="size-28" />
      {line ? null : (
        <p className="text-center text-[17px] font-semibold text-ink">
          Get a week of workouts that fits you.
        </p>
      )}
      <PrimaryButton onClick={onPlan}>Plan my workouts</PrimaryButton>
      <button
        type="button"
        onClick={skipPlans}
        className="min-h-11 text-[15px] font-semibold text-muted"
      >
        I know what I’m doing
      </button>
    </div>
  );
}

/** For everyone else: one quiet row. */
export function AskScribby({ onPlan }: { onPlan: () => void }) {
  return (
    <button
      type="button"
      onClick={onPlan}
      className="mt-3 flex min-h-16 w-full items-center gap-3 rounded-[20px] bg-fill px-3 text-left"
    >
      <span className="pointer-events-none">
        <BlobMascot className="relative size-11" />
      </span>
      <span className="flex-1 text-[15px] font-semibold text-ink">
        Want a plan? Ask Scribby
      </span>
      <Chevron />
    </button>
  );
}

export function TodaysWorkout({
  planned,
  cardioDay,
  doneToday,
  disabled,
  onStart,
  onChange,
}: {
  planned: Planned[];
  cardioDay: number | null;
  /** The routine they already finished today. */
  doneToday: string | null;
  disabled: boolean;
  onStart: (routine: RoutineSummary) => void;
  onChange: () => void;
}) {
  const today = weekday();
  const todays = planned.find((entry) => entry.day === today);
  const done = doneToday != null;
  const ahead = (day: number) => (day - today + 7) % 7 || 7;
  const next =
    todays && !done ? todays : [...planned].sort((a, b) => ahead(a.day) - ahead(b.day))[0]!;
  const isNow = next === todays && !done;
  const when = isNow ? "Today" : ahead(next.day) === 1 ? "Tomorrow" : WEEKDAYS[next.day];

  return (
    <div className="surface flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {isNow ? "Today" : done ? `Done for today. Next: ${when}` : `${cardioDay === today ? "Cardio day" : "Rest day"}. Next: ${when}`}
          </p>
          <h2 className="mt-0.5 text-[26px] font-bold leading-tight tracking-[-0.03em] text-ink">
            {next.routine.name}
          </h2>
          <p className="text-[15px] text-muted">{count(next.routine)}</p>
        </div>
        <BlobMascot className="relative size-16" />
      </div>
      <WeekStrip
        marks={marksFor(
          planned.map(({ day, routine }) => ({ day, name: routine.name })),
          cardioDay,
        )}
        today={today}
      />
      {isNow ? (
        <PrimaryButton onClick={() => onStart(next.routine)} disabled={disabled}>
          Start workout
        </PrimaryButton>
      ) : null}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold tracking-tight text-ink">Your plan</h3>
          <button
            type="button"
            onClick={onChange}
            className="-mr-2 min-h-11 px-2 text-[15px] font-medium text-muted"
          >
            Change plan
          </button>
        </div>
        <ul className="divide-y divide-line">
          {planned.map(({ day, routine }) => (
            <li key={routine.id} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="block text-base font-semibold text-ink">{routine.name}</span>
                <span className="block text-sm text-muted">
                  {WEEKDAYS[day]} · {count(routine)}
                </span>
              </span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Start ${routine.name}`}
                onClick={() => onStart(routine)}
                className="min-h-11 shrink-0 rounded-full bg-fill px-4 text-sm font-semibold text-ink disabled:opacity-40"
              >
                Start
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
