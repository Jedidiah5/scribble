"use client";

import { WEEKDAYS } from "@/lib/train/plan";

export type DayMark = { tag: string; kind: "workout" | "cardio" | "rest" };

/** Seven circles, Monday first. With `onToggle` each one is a button. */
export function WeekStrip({
  marks,
  today,
  onToggle,
}: {
  marks: DayMark[];
  today?: number;
  onToggle?: (day: number) => void;
}) {
  return (
    <ul className="grid grid-cols-7" aria-label="Your week">
      {marks.map((mark, day) => {
        const name = WEEKDAYS[day]!;
        const circle = `grid size-9 place-items-center rounded-full text-[13px] font-bold transition-colors ${
          mark.kind === "workout"
            ? "bg-ink text-card"
            : mark.kind === "cardio"
              ? "bg-line text-ink"
              : "bg-fill text-muted"
        } ${today === day ? "ring-2 ring-ink ring-offset-2 ring-offset-card" : ""}`;
        const inside = (
          <>
            <span className="text-[13px] text-muted">{name[0]}</span>
            <span className={circle}>{mark.tag}</span>
          </>
        );
        return (
          <li key={name}>
            {onToggle ? (
              <button
                type="button"
                aria-pressed={mark.kind === "workout"}
                aria-label={name}
                onClick={() => onToggle(day)}
                className="flex w-full flex-col items-center gap-1.5 py-1"
              >
                {inside}
              </button>
            ) : (
              <span className="flex flex-col items-center gap-1.5 py-1">
                <span className="sr-only">
                  {name}: {mark.kind}
                </span>
                <span aria-hidden="true" className="contents">
                  {inside}
                </span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
