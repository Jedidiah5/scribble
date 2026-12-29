"use client";

import { useEffect, useState } from "react";

import { Segmented } from "@/components/ui/Segmented";
import { MuscleMap } from "@/components/three/MuscleMap";
import type { FigureSex } from "@/lib/train/figure-sex";
import { loadMuscleWeekSummary } from "@/lib/train/load-muscle-week";
import {
  emptyMuscleWeekSummary,
  MUSCLE_MAP_LABELS,
  type MuscleMapGroup,
  type MuscleWeekSummary,
} from "@/lib/train/muscle-week";

const SIDES = [
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
] as const;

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
    <div className="surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            This week&apos;s muscles
          </h2>
          <p className="text-sm text-muted">
            {mapOpen ? "Drag to spin, tap a muscle" : "Last 7 days"}
          </p>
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
          className="btn-quiet min-h-11 rounded-full px-4 text-sm font-semibold"
        >
          {mapOpen ? "Hide" : "Show"}
        </button>
      </div>

      {mapOpen ? (
        <div className="rise mt-4">
          <Segmented
            label="Body side"
            options={SIDES}
            value={facing}
            onChange={setFacing}
            onCard
          />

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

        </div>
      ) : null}

      {selected && selectedStat ? (
        <div className="rise mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-fill px-3 py-2">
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
              className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
            >
              Clear filter
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
