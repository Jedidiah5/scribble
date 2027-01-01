"use client";

import { useState, useTransition } from "react";

import { BlobMascot } from "@/components/three/BlobMascot";
import { BackButton } from "@/components/ui/BackButton";
import { InkBubble } from "@/components/ui/InkBubble";
import { coachLine, type CoachMoment } from "@/lib/mascot/coach-lines";
import { useTone } from "@/lib/mascot/tone";
import type { FigureSex } from "@/lib/train/figure-sex";
import {
  BODY_PARTS,
  buildPlan,
  cleanDays,
  MAX_DAYS,
  setsText,
  splitLine,
  swapKey,
  USUAL_DAYS,
  WEEKDAYS,
  type Cardio,
  type Focus,
  type Level,
  type Place,
  type PlanAnswers,
  type Swaps,
  type WorkoutPlan,
} from "@/lib/train/plan";
import { savePlan } from "@/lib/train/save-plan";
import { ExerciseDemoThumb } from "./ExerciseDemoThumb";
import { WeekStrip, type DayMark } from "./WeekStrip";

type Choice<T> = { value: T; title: string; detail?: string };

const PLACES: Choice<Place>[] = [
  { value: "gym", title: "Full gym", detail: "Machines, cables and free weights" },
  { value: "home", title: "At home", detail: "Dumbbells and your own body weight" },
];
const LEVELS: Choice<Level>[] = [
  { value: "new", title: "I’m new", detail: "Easier lifts, fewer sets" },
  { value: "some", title: "I’ve done a bit", detail: "More sets, more variety" },
  { value: "regular", title: "I train regularly", detail: "Harder lifts, heavier sets" },
];
const FOCUSES: Choice<Focus>[] = [
  { value: "even", title: "No, train it all evenly" },
  ...BODY_PARTS.map((part) => ({
    value: part,
    title: part === "Legs" ? "Legs and glutes" : part,
  })),
];
const CARDIO: Choice<Cardio>[] = [
  { value: "none", title: "No, just weights" },
  { value: "after", title: "A little after each workout", detail: "10 minutes, easy pace" },
  { value: "own-day", title: "Yes, on its own day", detail: "30 minutes on a day off weights" },
];

const QUESTIONS = [
  { key: "place", title: "Where will you train?" },
  { key: "level", title: "How much have you trained before?" },
  { key: "days", title: "Which days can you train?" },
  { key: "focus", title: "Anything you want to focus on?" },
  { key: "cardio", title: "Do you want cardio too?" },
] as const;

const FIRST_ANSWERS: PlanAnswers = {
  place: "gym",
  level: "new",
  days: USUAL_DAYS[3]!,
  focus: "even",
  cardio: "none",
};

export function marksFor(
  workouts: { name: string; day: number }[],
  cardioDay: number | null,
): DayMark[] {
  return WEEKDAYS.map((_, day) => {
    const workout = workouts.find((w) => w.day === day);
    if (workout) return { tag: workout.name[0]!, kind: "workout" };
    return day === cardioDay ? { tag: "C", kind: "cardio" } : { tag: "", kind: "rest" };
  });
}

function toggled(days: number[], day: number): number[] {
  if (!days.includes(day)) return days.length < MAX_DAYS ? cleanDays([...days, day]) : days;
  return days.length > 1 ? days.filter((d) => d !== day) : days;
}

/** Scribby asks five things, then shows the week. Nothing is saved until they say so. */
export function WorkoutPlanner({
  sex,
  start,
  onBack,
  onSaved,
  onOpenExercise,
}: {
  sex: FigureSex;
  /** The plan they have now, when they are changing it. */
  start?: { answers: PlanAnswers; swaps: Swaps };
  onBack: () => void;
  onSaved: () => void;
  onOpenExercise: (name: string) => void;
}) {
  const [answers, setAnswers] = useState<PlanAnswers>(start?.answers ?? FIRST_ANSWERS);
  const [swaps, setSwaps] = useState<Swaps>(start?.swaps ?? {});
  /** A question, then the plan. Someone changing a plan lands on the plan. */
  const [step, setStep] = useState(start ? QUESTIONS.length : 0);
  const [openWorkout, setOpenWorkout] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const tone = useTone();
  const plan = buildPlan(answers, swaps);

  const go = (next: number) => {
    setStep(next);
    window.scrollTo(0, 0);
  };
  const answer = (change: Partial<PlanAnswers>) => {
    setAnswers((now) => ({ ...now, ...change }));
    // Other days keep the swaps they made. Any other answer changes the exercises.
    if (!change.days) setSwaps({});
    setError(null);
  };
  const toggleDay = (day: number) => answer({ days: toggled(answers.days, day) });
  const save = () => {
    startSaving(async () => {
      setError(null);
      const result = await savePlan(plan, { answers, swaps });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved();
    });
  };

  if (openWorkout != null && plan.workouts[openWorkout]) {
    const workout = plan.workouts[openWorkout];
    return (
      <section className="push-in flex flex-1 flex-col gap-4">
        <BackButton
          onClick={() => {
            setOpenWorkout(null);
            window.scrollTo(0, 0);
          }}
        />
        <header className="px-1">
          <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.035em] text-ink">
            {workout.name}
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {WEEKDAYS[workout.day]} · {workout.exercises.length} exercises · about{" "}
            {workout.minutes} min
          </p>
        </header>
        <ul className="surface divide-y divide-line px-4 py-1">
          {workout.exercises.map((exercise) => (
            <li key={exercise.slot} className="flex items-center gap-3 py-2.5">
              <button
                type="button"
                onClick={() => onOpenExercise(exercise.name)}
                aria-label={`How to do ${exercise.name}`}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left"
              >
                <ExerciseDemoThumb name={exercise.name} sex={sex} size={56} />
                <span className="min-w-0">
                  <span className="block text-base font-semibold leading-tight text-ink">
                    {exercise.name}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted">{setsText(exercise)}</span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`Swap ${exercise.name}`}
                onClick={() => {
                  const key = swapKey(answers.days.length, openWorkout, exercise.slot);
                  setSwaps((now) => ({ ...now, [key]: (now[key] ?? 0) + 1 }));
                }}
                className="min-h-11 shrink-0 rounded-full bg-fill px-4 text-sm font-semibold text-ink"
              >
                Swap
              </button>
            </li>
          ))}
        </ul>
        <p className="px-1 text-[15px] text-muted">
          {answers.level === "new"
            ? "Pick a weight you could lift two or three more times. When it feels easy, go up a little. Tap an exercise to see how it’s done."
            : "Hit every rep? Add a little weight next time. Tap an exercise to see how it’s done."}
        </p>
      </section>
    );
  }

  if (step >= QUESTIONS.length) {
    return (
      <section className="push-in flex flex-1 flex-col gap-4">
        <BackButton onClick={() => (start ? onBack() : go(QUESTIONS.length - 1))} />
        <Says line={coachLine(tooManyDays(answers) ? "tooMany" : "done", tone)} />
        <PlanWeek plan={plan} answers={answers} onToggleDay={toggleDay} />
        {plan.workouts.map((workout, i) => (
          <button
            key={workout.name}
            type="button"
            onClick={() => {
              setOpenWorkout(i);
              window.scrollTo(0, 0);
            }}
            className="surface press-row flex flex-col gap-3 p-4 text-left"
          >
            <span className="flex w-full items-center justify-between gap-3">
              <span>
                <span className="block text-lg font-bold tracking-tight text-ink">
                  {workout.name}
                </span>
                <span className="block text-sm text-muted">
                  {WEEKDAYS[workout.day]} · {workout.exercises.length} exercises · about{" "}
                  {workout.minutes} min
                </span>
              </span>
              <Chevron />
            </span>
            <span className="flex">
              {workout.exercises.slice(0, 6).map((exercise) => (
                <span key={exercise.slot} className="-mr-1">
                  <ExerciseDemoThumb name={exercise.name} sex={sex} size={52} />
                </span>
              ))}
            </span>
          </button>
        ))}
        {answers.cardio !== "none" ? (
          <div className="surface p-4">
            <h2 className="text-lg font-bold tracking-tight text-ink">Cardio</h2>
            <p className="text-sm text-muted">
              {plan.cardioDay != null
                ? `${WEEKDAYS[plan.cardioDay]} · 30 minutes. Walk, bike or run.`
                : "10 minutes after each workout. Walk uphill or bike."}
            </p>
          </div>
        ) : null}
        {error ? <p className="text-sm text-tomato">{error}</p> : null}
        <div className="flex flex-col">
          <PrimaryButton onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Use this plan"}
          </PrimaryButton>
          <button
            type="button"
            onClick={() => go(0)}
            className="min-h-12 text-[15px] font-semibold text-muted"
          >
            Change my answers
          </button>
        </div>
      </section>
    );
  }

  const question = QUESTIONS[step]!;
  const line: CoachMoment =
    question.key !== "days"
      ? question.key
      : tooManyDays(answers)
        ? "tooMany"
        : (answers.days.length as 1 | 2 | 3 | 4 | 5 | 6);

  return (
    <section className="push-in flex flex-1 flex-col gap-4">
      <div className="flex items-center gap-3">
        <BackButton onClick={() => (step === 0 ? onBack() : go(step - 1))} />
        <div
          className="grid flex-1 grid-cols-5 gap-1.5"
          role="progressbar"
          aria-label="Questions"
          aria-valuemin={1}
          aria-valuemax={QUESTIONS.length}
          aria-valuenow={step + 1}
        >
          {QUESTIONS.map(({ key }, i) => (
            <span
              key={key}
              className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-ink" : "bg-line"}`}
            />
          ))}
        </div>
        <span className="w-11 text-right text-sm font-semibold text-muted">
          {step + 1} of {QUESTIONS.length}
        </span>
      </div>
      <Says line={coachLine(line, tone)} />
      <h1 className="text-balance px-1 text-center text-[27px] font-bold leading-[1.15] tracking-[-0.03em] text-ink">
        {question.title}
      </h1>

      {question.key === "place" ? (
        <Choices choices={PLACES} value={answers.place} onPick={(place) => answer({ place })} />
      ) : null}
      {question.key === "level" ? (
        <Choices choices={LEVELS} value={answers.level} onPick={(level) => answer({ level })} />
      ) : null}
      {question.key === "focus" ? (
        <Choices
          choices={FOCUSES}
          value={answers.focus}
          onPick={(focus) => answer({ focus })}
          pairs
        />
      ) : null}
      {question.key === "cardio" ? (
        <Choices choices={CARDIO} value={answers.cardio} onPick={(cardio) => answer({ cardio })} />
      ) : null}
      {question.key === "days" ? (
        <>
          <div className="grid grid-cols-6 gap-2" role="group" aria-label="Days a week">
            {Object.keys(USUAL_DAYS).map(Number).map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={answers.days.length === count}
                aria-label={count === 1 ? "1 day a week" : `${count} days a week`}
                onClick={() => answer({ days: USUAL_DAYS[count]! })}
                className={`h-14 rounded-2xl text-xl font-bold transition-colors ${
                  answers.days.length === count ? "bg-ink text-card" : "bg-card text-ink"
                }`}
              >
                {count}
              </button>
            ))}
          </div>
          <div className="surface flex flex-col gap-3 p-4">
            <WeekStrip marks={marksFor(plan.workouts, null)} onToggle={toggleDay} />
            <p className="text-balance text-center text-[15px] text-ink">
              {splitLine(answers.days, answers.level)}
            </p>
            <p className="text-center text-[13px] text-muted">
              Tap the days that work for you.
            </p>
          </div>
        </>
      ) : null}

      <div className="sticky bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-10 mt-auto pt-2">
        <PrimaryButton onClick={() => go(step + 1)}>
          {step === QUESTIONS.length - 1 ? "Show me my plan" : "Next"}
        </PrimaryButton>
      </div>
    </section>
  );
}

const tooManyDays = ({ level, days }: PlanAnswers) => level === "new" && days.length > 4;

function PlanWeek({
  plan,
  answers,
  onToggleDay,
}: {
  plan: WorkoutPlan;
  answers: PlanAnswers;
  onToggleDay: (day: number) => void;
}) {
  return (
    <>
      <header className="px-1">
        <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.035em] text-ink">
          Your week
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          {answers.place === "gym" ? "Full gym" : "At home"} · {answers.days.length}{" "}
          {answers.days.length === 1 ? "day" : "days"}
          {answers.focus === "even" ? "" : ` · extra ${answers.focus.toLowerCase()}`}
        </p>
      </header>
      <div className="surface flex flex-col gap-3 p-4">
        <WeekStrip marks={marksFor(plan.workouts, plan.cardioDay)} onToggle={onToggleDay} />
        <p className="text-center text-[13px] text-muted">
          Working that day? Tap it off and tap another.
        </p>
        <div className="border-t border-line pt-3">
          <p className="text-sm text-muted">Times a week you train each part</p>
          <dl className="mt-2 grid grid-cols-6 text-center">
            {plan.times.map(({ part, count }) => (
              <div key={part} className="flex flex-col-reverse">
                <dt className="text-[11.5px] tracking-tight text-muted">{part}</dt>
                <dd className="text-[22px] font-bold tabular-nums tracking-tight text-ink">
                  {count}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </>
  );
}

function Choices<T extends string>({
  choices,
  value,
  onPick,
  pairs = false,
}: {
  choices: Choice<T>[];
  value: T;
  onPick: (value: T) => void;
  /** Two to a row after the first, so a long list fits above the button. */
  pairs?: boolean;
}) {
  return (
    <div className={pairs ? "grid grid-cols-2 gap-2.5 [&>:first-child]:col-span-2" : "flex flex-col gap-2.5"}>
      {choices.map((choice) => {
        const on = choice.value === value;
        return (
          <button
            key={choice.value}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(choice.value)}
            className={`flex min-h-14 flex-col justify-center rounded-[20px] px-5 py-2.5 text-left transition-colors ${
              on ? "bg-ink text-card" : "bg-card text-ink"
            }`}
          >
            <span className="text-[17px] font-semibold">{choice.title}</span>
            {choice.detail ? (
              <span className={`text-sm ${on ? "opacity-75" : "text-muted"}`}>{choice.detail}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Scribby under his bubble. On Quiet he is just there. */
export function Says({ line, size = "size-24" }: { line: string | null; size?: string }) {
  return (
    <div className="flex flex-col items-center gap-5 pt-1">
      <div role="status" className="contents">
        {line ? (
          <InkBubble>
            <p className="max-w-64 text-balance text-base font-semibold leading-tight text-ink">
              {line}
            </p>
          </InkBubble>
        ) : null}
      </div>
      <BlobMascot className={`relative ${size}`} />
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-14 w-full rounded-full bg-ink px-5 text-[17px] font-semibold text-card disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-muted"
      aria-hidden="true"
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}
