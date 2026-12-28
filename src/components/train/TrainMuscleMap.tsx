"use client";

import { useEffect, useState } from "react";

import { MuscleMap } from "@/components/three/MuscleMap";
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
  refreshKey = 0,
}: {
  selected: MuscleMapGroup | null;
  onSelect: (group: MuscleMapGroup | null) => void;
  refreshKey?: number;
}) {
  const [summary, setSummary] = useState<MuscleWeekSummary>(
    emptyMuscleWeekSummary,
  );
  const [facing, setFacing] = useState<"front" | "back">("front");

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
    <div className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
            Last 7 days
          </p>
          <h2 className="mt-1 font-sans text-2xl font-semibold tracking-tight text-ink">
            Muscle map
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFacing("front")}
            className={`min-h-11 rounded-full px-4 font-sans text-sm font-semibold ${
              facing === "front"
                ? "bg-ink text-card"
                : "border border-black/[0.08] bg-card text-ink"
            }`}
          >
            Front
          </button>
          <button
            type="button"
            onClick={() => setFacing("back")}
            className={`min-h-11 rounded-full px-4 font-sans text-sm font-semibold ${
              facing === "back"
                ? "bg-ink text-card"
                : "border border-black/[0.08] bg-card text-ink"
            }`}
          >
            Back
          </button>
        </div>
      </div>

      <div className="mt-2">
        <MuscleMap
          summary={summary}
          selected={selected}
          facing={facing}
          onSelect={onSelect}
        />
      </div>

      <p className="mt-1 font-sans text-sm text-muted">
        Drag to spin. Tap a muscle to see weekly sets and filter the library.
      </p>

      {selected && selectedStat ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-fill px-3 py-2">
          <p className="font-sans text-sm font-semibold tabular-nums text-ink">
            {MUSCLE_MAP_LABELS[selected]} · {selectedStat.sets} set
            {selectedStat.sets === 1 ? "" : "s"} this week
          </p>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="min-h-11 rounded-full border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
          >
            Clear filter
          </button>
        </div>
      ) : null}
    </div>
  );
}
