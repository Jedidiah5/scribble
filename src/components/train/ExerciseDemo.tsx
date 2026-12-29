"use client";

import dynamic from "next/dynamic";

import type { FigureSex } from "@/lib/train/figure-sex";

const ExerciseDemoCanvas = dynamic(
  () => import("./ExerciseDemoCanvas").then((mod) => mod.ExerciseDemoCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-2xl bg-fill font-sans text-sm text-muted">
        Loading demo…
      </div>
    ),
  },
);

export function ExerciseDemo({
  clipId,
  shares,
  sex,
  compact = false,
}: {
  clipId: string;
  shares: number[];
  sex: FigureSex;
  compact?: boolean;
}) {
  return (
    <ExerciseDemoCanvas
      key={`${sex}:${clipId}`}
      clipId={clipId}
      sharesKey={shares.join(",")}
      sex={sex}
      compact={compact}
    />
  );
}
