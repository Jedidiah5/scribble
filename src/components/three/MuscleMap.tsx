"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import type { FigureSex } from "@/lib/train/figure-sex";
import type { MuscleMapGroup, MuscleWeekSummary } from "@/lib/train/muscle-week";

function Loading() {
  return (
    <div className="flex h-[28rem] w-full items-center justify-center sm:h-[32rem]">
      <p className="font-sans text-sm text-muted">Loading the muscle map…</p>
    </div>
  );
}

/** Starting 3D holds up the whole phone for a moment, so let the page and any quick tap go first. */
const SETTLE_MS = 350;

const MuscleMapCanvas = dynamic(
  () => import("./MuscleMapCanvas").then((mod) => mod.MuscleMapCanvas),
  {
    ssr: false,
    loading: Loading,
  },
);

export function MuscleMap({
  summary,
  selected,
  facing,
  sex,
  onSelect,
}: {
  summary: MuscleWeekSummary;
  selected: MuscleMapGroup | null;
  facing: "front" | "back";
  sex: FigureSex;
  onSelect: (group: MuscleMapGroup | null) => void;
}) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(true), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div data-scribble-canvas="muscle" className="relative h-[28rem] w-full sm:h-[32rem]">
      {settled ? (
        <MuscleMapCanvas
          summary={summary}
          selected={selected}
          facing={facing}
          sex={sex}
          onSelect={onSelect}
        />
      ) : (
        <Loading />
      )}
    </div>
  );
}
