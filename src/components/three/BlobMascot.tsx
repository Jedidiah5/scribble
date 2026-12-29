"use client";

import dynamic from "next/dynamic";

import type { MuscleMapGroup } from "@/lib/train/muscle-week";
import type { BlobMascotMode } from "./BlobMascotCanvas";
import { CanvasFallback } from "./CanvasFallback";

const BlobMascotCanvas = dynamic(
  () => import("./BlobMascotCanvas").then((mod) => mod.BlobMascotCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="blob" className="h-44 w-full sm:h-52" />
    ),
  },
);

export function BlobMascot({
  happiness,
  fullness,
  celebrate,
  morphMuscle,
  mode = "today",
  className = "relative h-44 w-full sm:h-52",
}: {
  happiness?: number;
  fullness?: number;
  celebrate?: boolean;
  morphMuscle?: MuscleMapGroup | null;
  mode?: BlobMascotMode;
  className?: string;
}) {
  return (
    <div data-scribble-canvas="blob" className={className}>
      <BlobMascotCanvas
        happiness={happiness}
        fullness={fullness}
        celebrate={celebrate}
        morphMuscle={morphMuscle}
        mode={mode}
      />
    </div>
  );
}
