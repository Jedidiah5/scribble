"use client";

import { useEffect, useState } from "react";

import { MuscleMap } from "@/components/three/MuscleMap";
import type { FigureSex } from "@/lib/train/figure-sex";
import { loadMuscleWeekSummary } from "@/lib/train/load-muscle-week";
import {
  emptyMuscleWeekSummary,
  MUSCLE_MAP_LABELS,
  type MuscleMapGroup,
  type MuscleWeekSummary,
} from "@/lib/train/muscle-week";

export function TrainMuscleMap({
  selected,
  onSelect,
  onShowExercises,
  sex,
  refreshKey = 0,
}: {
  selected: MuscleMapGroup | null;
  onSelect: (group: MuscleMapGroup | null) => void;
  onShowExercises?: () => void;
  sex: FigureSex;
  refreshKey?: number;
}) {
  const [summary, setSummary] = useState<MuscleWeekSummary>(
    emptyMuscleWeekSummary,
  );
  const [facing, setFacing] = useState<"front" | "back">("front");
  const [open, setOpen] = useState(true);
  const mapOpen = open || selected != null;
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(
    null,
  );

  useEffect(() => {
    let alive = true;
    loadMuscleWeekSummary()
      .then((next) => {
        if (alive) setSummary(next);
      })
      .catch(() => {
        if (alive) setSummary(emptyMuscleWeekSummary());
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  const selectedStat = selected ? summary[selected] : null;

  return (
    <div className="relative rounded-2xl p-4">
      <div className="glass absolute inset-0 rounded-2xl" aria-hidden="true" />
      <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
            Last 7 days
          </p>
          <h2 className="mt-1 font-sans text-2xl font-semibold tracking-tight text-ink">
            This week&apos;s muscles
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            if (mapOpen) {
              setOpen(false);
              if (selected) onSelect(null);
              return;
            }
            setOpen(true);
          }}
          className="glass-pill min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
        >
          {mapOpen ? "Hide map" : "Show map"}
        </button>
      </div>

      {mapOpen ? (
        <div className="scribble-sheet mt-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFacing("front")}
              className={`min-h-11 rounded-full px-4 font-sans text-sm font-semibold ${
                facing === "front" ? "bg-ink text-card" : "glass-pill text-ink"
              }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setFacing("back")}
              className={`min-h-11 rounded-full px-4 font-sans text-sm font-semibold ${
                facing === "back" ? "bg-ink text-card" : "glass-pill text-ink"
              }`}
            >
              Back
            </button>
          </div>

          <div className="relative mt-2">
            <MuscleMap
              summary={summary}
              selected={selected}
              facing={facing}
              sex={sex}
              onSelect={onSelect}
              onTapFeedback={(point) =>
                setRipple({ ...point, id: Date.now() })
              }
            />
            {ripple ? (
              <span
                key={ripple.id}
                className="muscle-ripple"
                style={{ left: ripple.x, top: ripple.y }}
              />
            ) : null}
          </div>

          <p className="mt-1 font-sans text-sm text-muted">
            Drag to spin. Tap a muscle to highlight it, then show matching
            exercises.
          </p>
        </div>
      ) : (
        <p className="mt-2 font-sans text-sm text-muted">
          Open the map to see which muscles you trained this week.
        </p>
      )}

      {selected && selectedStat ? (
        <div className="scribble-filter-in mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-fill px-3 py-2">
          <p className="font-sans text-sm font-semibold tabular-nums text-ink">
            {MUSCLE_MAP_LABELS[selected]} · {selectedStat.sets} set
            {selectedStat.sets === 1 ? "" : "s"} this week
          </p>
          <div className="flex flex-wrap gap-2">
            {onShowExercises ? (
              <button
                type="button"
                onClick={onShowExercises}
                className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card"
              >
                Show exercises
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="glass-pill min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
            >
              Clear filter
            </button>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
