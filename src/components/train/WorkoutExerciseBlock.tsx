"use client";

import { demoForExercise } from "@/lib/train/exercise-demos";
import type { ActiveExercise } from "@/lib/db/dexie";
import type { FigureSex } from "@/lib/train/figure-sex";
import { formatPreviousSet, formatRestLabel } from "@/lib/train/logger-format";
import { previousSetForIndex } from "@/lib/train/previous-sets";
import {
  displayWeight,
  storeWeightKg,
  type WeightUnit,
} from "@/lib/nutrition/units";
import { tapHaptic } from "@/lib/ui/haptics";
import type { ExerciseSummary } from "@/lib/train/types";
import { ExerciseDemoThumb } from "./ExerciseDemoThumb";

type Props = {
  exercise: ActiveExercise;
  sex: FigureSex;
  unit: WeightUnit;
  pending: boolean;
  onOpen: (exercise: ExerciseSummary) => void;
  onRest: () => void;
  onNote: () => void;
  onMenu: () => void;
  onPatchSet: (
    setId: string,
    patch: { weightKg?: number | null; reps?: number | null },
  ) => void;
  onComplete: (setId: string) => void;
  onAddSet: () => void;
};

export function WorkoutExerciseBlock({
  exercise,
  sex,
  unit,
  pending,
  onOpen,
  onRest,
  onNote,
  onMenu,
  onPatchSet,
  onComplete,
  onAddSet,
}: Props) {
  const demo = demoForExercise(exercise.name);
  const shares = demo?.muscles.map((muscle) => muscle.share) ?? [];
  const note = exercise.notes?.trim() ?? "";

  return (
    <article className="rise border-b border-line px-4 py-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            onOpen({
              id: exercise.exerciseId,
              name: exercise.name,
              muscle_group: null,
              equipment: null,
              type: exercise.type,
              owner_id: null,
            })
          }
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
        >
          {demo ? (
            <ExerciseDemoThumb
              key={`${sex}:${demo.clipId}`}
              clipId={demo.clipId}
              shares={shares}
              sex={sex}
              shape="circle"
              size={44}
            />
          ) : (
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-fill text-[10px] font-semibold text-muted">
              Lift
            </span>
          )}
          <span className="truncate text-[17px] font-semibold tracking-tight text-ink">
            {exercise.name}
          </span>
        </button>
        <button
          type="button"
          aria-label={`${exercise.name} actions`}
          onClick={onMenu}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <circle cx="8" cy="3.2" r="1.4" fill="currentColor" />
            <circle cx="8" cy="8" r="1.4" fill="currentColor" />
            <circle cx="8" cy="12.8" r="1.4" fill="currentColor" />
          </svg>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRest}
          className="btn-quiet inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"
        >
          <svg
            viewBox="0 0 16 16"
            width="15"
            height="15"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <circle cx="8" cy="8.5" r="5.2" />
            <path d="M8 6v3l2 1.2" strokeLinecap="round" />
          </svg>
          {formatRestLabel(exercise.restS)}
        </button>
        <button
          type="button"
          onClick={onNote}
          className="btn-quiet inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"
        >
          <svg
            viewBox="0 0 16 16"
            width="15"
            height="15"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M4 2.5h6.2L13 5.4V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" />
            <path d="M10 2.6V6h3.2" />
          </svg>
          {note ? "Note · On" : "Note"}
        </button>
      </div>

      {note ? (
        <p className="mt-2 text-sm text-muted">{note}</p>
      ) : null}

      <div className="mt-3 grid grid-cols-[2.75rem_minmax(0,1fr)_4.4rem_3.8rem_2.75rem] items-center gap-x-1.5 text-[11px] font-semibold tracking-wide text-muted">
        <span>SET</span>
        <span>PREVIOUS</span>
        <span className="inline-flex items-center justify-center gap-1">
          <svg
            viewBox="0 0 16 16"
            width="13"
            height="13"
            aria-hidden="true"
            fill="currentColor"
          >
            <rect x="0.6" y="5.2" width="2.1" height="5.6" rx="0.5" />
            <rect x="2.6" y="6.1" width="1.3" height="3.8" rx="0.4" />
            <rect x="12.1" y="6.1" width="1.3" height="3.8" rx="0.4" />
            <rect x="13.3" y="5.2" width="2.1" height="5.6" rx="0.5" />
            <rect x="3.6" y="7.2" width="8.8" height="1.6" rx="0.5" />
          </svg>
          {unit.toUpperCase()}
        </span>
        <span className="text-center">REPS</span>
        <span className="sr-only">Complete</span>
        <span aria-hidden="true" className="grid place-items-center">
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m3 8.5 3.2 3.2L13 5" />
          </svg>
        </span>
      </div>

      <ul className="mt-1 flex flex-col gap-1">
        {exercise.sets.map((set) => {
          const done = !!set.completedAt;
          const previous = previousSetForIndex(
            exercise.previousSets,
            set.setIndex,
            { weightKg: exercise.lastWeightKg, reps: exercise.lastReps },
          );
          return (
            <li
              key={set.id}
              className={`grid grid-cols-[2.75rem_minmax(0,1fr)_4.4rem_3.8rem_2.75rem] items-center gap-x-1.5 rounded-2xl py-0.5 ${
                done ? "bg-fill" : ""
              }`}
            >
              <span className="grid size-11 place-items-center">
                <span
                  className={`grid size-8 place-items-center rounded-lg text-sm font-semibold tabular-nums text-ink ${
                    done ? "bg-card" : "bg-fill"
                  }`}
                >
                  {set.isWarmup ? "W" : set.setIndex + 1}
                </span>
              </span>
              <span className="truncate text-[13px] tabular-nums text-muted">
                {previous
                  ? formatPreviousSet(previous.weightKg, previous.reps, unit)
                  : "-"}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                disabled={done || pending}
                aria-label={`${exercise.name} set ${set.setIndex + 1} weight`}
                value={
                  set.weightKg == null
                    ? ""
                    : String(displayWeight(set.weightKg, unit))
                }
                onChange={(e) =>
                  onPatchSet(set.id, {
                    weightKg:
                      e.target.value === ""
                        ? null
                        : storeWeightKg(Number(e.target.value), unit),
                  })
                }
                className="field min-h-11 w-full rounded-xl px-1 text-center tabular-nums"
                placeholder={
                  previous?.weightKg != null
                    ? String(displayWeight(previous.weightKg, unit))
                    : unit
                }
              />
              <input
                type="number"
                inputMode="numeric"
                disabled={done || pending}
                aria-label={`${exercise.name} set ${set.setIndex + 1} reps`}
                value={set.reps ?? ""}
                onChange={(e) =>
                  onPatchSet(set.id, {
                    reps:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className="field min-h-11 w-full rounded-xl px-1 text-center tabular-nums"
                placeholder={
                  previous?.reps != null ? String(previous.reps) : "reps"
                }
              />
              {done ? (
                <span
                  role="img"
                  aria-label={`Set ${set.setIndex + 1} done`}
                  className="pop grid size-11 place-items-center rounded-xl bg-ink text-card"
                >
                  <svg
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m3 8.5 3.2 3.2L13 5" />
                  </svg>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  aria-label={`Finish set ${set.setIndex + 1}`}
                  onClick={() => {
                    tapHaptic(12);
                    onComplete(set.id);
                  }}
                  className="btn-quiet grid size-11 place-items-center rounded-xl text-muted disabled:opacity-40"
                >
                  <svg
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m3 8.5 3.2 3.2L13 5" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        disabled={pending}
        onClick={onAddSet}
        className="btn-quiet mt-3 min-h-11 w-full rounded-2xl px-3 text-sm font-semibold"
      >
        + Add Set
      </button>
    </article>
  );
}
