"use client";

import dynamic from "next/dynamic";

import type { FigureSex } from "@/lib/train/figure-sex";
import type { MuscleMapGroup, MuscleWeekSummary } from "@/lib/train/muscle-week";
import { CanvasFallback } from "./CanvasFallback";

const MuscleMapCanvas = dynamic(
  () => import("./MuscleMapCanvas").then((mod) => mod.MuscleMapCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="muscle" className="h-[28rem] w-full sm:h-[32rem]" />
    ),
  },
);

export function MuscleMap({
  summary,
  selected,
  facing,
  sex,
  onSelect,
  onTapFeedback,
}: {
  summary: MuscleWeekSummary;
  selected: MuscleMapGroup | null;
  facing: "front" | "back";
  sex: FigureSex;
  onSelect: (group: MuscleMapGroup | null) => void;
  onTapFeedback?: (point: { x: number; y: number }) => void;
}) {
  return (
    <div data-scribble-canvas="muscle" className="relative h-[28rem] w-full sm:h-[32rem]">
      <MuscleMapCanvas
        summary={summary}
        selected={selected}
        facing={facing}
        sex={sex}
        onSelect={onSelect}
        onTapFeedback={onTapFeedback}
      />
    </div>
  );
}
