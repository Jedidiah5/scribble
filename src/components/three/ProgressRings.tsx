"use client";

import dynamic from "next/dynamic";

import type { DailyRingRatios } from "@/lib/today/progress-rings";
import { CanvasFallback } from "./CanvasFallback";

const ProgressRingsCanvas = dynamic(
  () =>
    import("./ProgressRingsCanvas").then((mod) => mod.ProgressRingsCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="rings" className="h-44 w-full sm:h-52" />
    ),
  },
);

export function ProgressRings({
  ratios,
}: {
  ratios: DailyRingRatios;
}) {
  return (
    <div data-scribble-canvas="rings" className="relative h-44 w-full sm:h-52">
      <ProgressRingsCanvas ratios={ratios} />
    </div>
  );
}
