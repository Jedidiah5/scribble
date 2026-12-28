"use client";

import dynamic from "next/dynamic";

import type { MuscleMapGroup, MuscleWeekSummary } from "@/lib/train/muscle-week";
import { CanvasFallback } from "./CanvasFallback";

const MuscleMapCanvas = dynamic(
  () => import("./MuscleMapCanvas").then((mod) => mod.MuscleMapCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="muscle" className="h-64 w-full sm:h-72" />
    ),
  },
);

export function MuscleMap({
  summary,
  selected,
  facing,
  onSelect,
}: {
  summary: MuscleWeekSummary;
  selected: MuscleMapGroup | null;
  facing: "front" | "back";
  onSelect: (group: MuscleMapGroup | null) => void;
}) {
  return (
    <div data-scribble-canvas="muscle" className="relative h-64 w-full sm:h-72">
      <MuscleMapCanvas
        summary={summary}
        selected={selected}
        facing={facing}
        onSelect={onSelect}
      />
    </div>
  );
}
