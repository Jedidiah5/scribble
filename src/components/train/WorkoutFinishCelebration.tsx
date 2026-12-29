"use client";

import { BlobMascot } from "@/components/three/BlobMascot";
import type { MuscleMapGroup } from "@/lib/train/muscle-week";

export function WorkoutFinishCelebration({
  muscle,
  isPr,
  summary,
  onDone,
}: {
  muscle: MuscleMapGroup;
  isPr: boolean;
  summary: string;
  onDone: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4">
      <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
        Workout finished
      </p>
      <h1 className="font-sans text-4xl font-semibold tracking-tight text-ink">
        {isPr ? "New personal record" : "Nice session"}
      </h1>
      <BlobMascot
        mode="finish"
        morphMuscle={muscle}
        celebrate={isPr}
        happiness={isPr ? 1 : 0.8}
        fullness={0.7}
        className="relative h-56 w-full"
      />
      <p className="font-sans text-sm text-muted">{summary}</p>
      <button
        type="button"
        onClick={onDone}
        className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card"
      >
        Back to Train
      </button>
    </section>
  );
}
