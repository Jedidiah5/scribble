"use client";

import { useEffect, useRef, useState } from "react";

import { Segmented } from "@/components/ui/Segmented";
import { MuscleMap } from "@/components/three/MuscleMap";
import type { FigureSex } from "@/lib/train/figure-sex";
import { loadMuscleWeekSummary } from "@/lib/train/load-muscle-week";
import {
  emptyMuscleWeekSummary,
  MUSCLE_EXERCISE_LABELS,
  type MuscleMapGroup,
  type MuscleWeekSummary,
} from "@/lib/train/muscle-week";
import type { ExerciseSummary } from "@/lib/train/types";
import { MuscleExercises } from "./MuscleExercises";

const SIDES = [
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
] as const;

export function TrainMuscleMap({
  selected,
  onSelect,
  onOpenExercise,
  sex,
  refreshKey = 0,
}: {
  selected: MuscleMapGroup | null;
  onSelect: (group: MuscleMapGroup | null) => void;
  onOpenExercise: (exercise: ExerciseSummary) => void;
  sex: FigureSex;
  refreshKey?: number;
}) {
  const [summary, setSummary] = useState<MuscleWeekSummary>(
    emptyMuscleWeekSummary,
  );
  const [facing, setFacing] = useState<"front" | "back">("front");
  const [open, setOpen] = useState(true);
  const mapOpen = open || selected != null;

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

  // After a tap, bring the first exercises up from behind the tab bar.
  const resultsRef = useRef<HTMLDivElement>(null);
  const lastSelected = useRef(selected);
  useEffect(() => {
    if (selected === lastSelected.current) return;
    lastSelected.current = selected;
    if (!selected) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({
      block: "nearest",
      behavior: still ? "auto" : "smooth",
    });
  }, [selected]);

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
            />
          </div>

        </div>
      ) : null}

      {selected && selectedStat ? (
        <div className="rise mt-3">
          <div
            ref={resultsRef}
            className="flex scroll-mb-64 items-center justify-between gap-2"
          >
            <div>
              <h3 className="text-[17px] font-semibold tracking-tight text-ink">
                {MUSCLE_EXERCISE_LABELS[selected]} exercises
              </h3>
              <p className="text-sm tabular-nums text-muted">
                {selectedStat.sets} set{selectedStat.sets === 1 ? "" : "s"} this week
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="btn-quiet min-h-11 rounded-full px-4 text-sm font-semibold"
            >
              Clear
            </button>
          </div>
          <MuscleExercises group={selected} sex={sex} onOpen={onOpenExercise} />
        </div>
      ) : null}
    </div>
  );
}
