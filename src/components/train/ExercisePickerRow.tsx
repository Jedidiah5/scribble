"use client";

import type { FigureSex } from "@/lib/train/figure-sex";
import type { ExerciseSummary } from "@/lib/train/types";
import { ExerciseDemoThumb } from "./ExerciseDemoThumb";

export function ExercisePickerRow({
  exercise,
  sex,
  addLabel = "Add",
  onAdd,
  onOpen,
}: {
  exercise: ExerciseSummary;
  sex: FigureSex;
  addLabel?: string;
  onAdd?: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="surface-inset flex min-h-14 items-center gap-2 rounded-2xl px-2 py-2">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
      >
        <ExerciseDemoThumb name={exercise.name} sex={sex} />
        <span className="min-w-0">
          <span className="block truncate font-sans text-sm font-semibold text-ink">
            {exercise.name}
          </span>
          <span className="block font-sans text-xs text-muted">
            {[exercise.muscle_group, exercise.equipment].filter(Boolean).join(" · ")}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${exercise.name} demo`}
        className="btn-quiet min-h-11 min-w-11 rounded-full px-3 font-sans text-sm font-semibold"
      >
        Info
      </button>
      {onAdd ? (
        <button
          type="button"
          onClick={onAdd}
          className="min-h-11 rounded-full bg-ink px-3 font-sans text-xs font-semibold text-card"
        >
          {addLabel}
        </button>
      ) : null}
    </div>
  );
}
