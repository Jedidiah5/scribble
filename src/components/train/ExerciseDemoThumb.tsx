"use client";

import { useState } from "react";

import { demoPosterUrl } from "@/lib/train/exercise-demos";
import { requestDemoPoster } from "@/lib/train/demo-poster-renderer";
import type { FigureSex } from "@/lib/train/figure-sex";

export function ExerciseDemoThumb({
  clipId,
  shares,
  sex,
}: {
  clipId: string;
  shares: number[];
  sex: FigureSex;
}) {
  const staticSrc = demoPosterUrl(clipId, sex);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);

  return (
    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-fill">
      {/* Poster stills are local JPEGs, with a shared renderer fallback. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={fallbackSrc ?? staticSrc}
        alt=""
        width={56}
        height={56}
        className="h-full w-full object-cover"
        onError={() => {
          if (fallbackSrc) return;
          void requestDemoPoster(clipId, sex, shares).then((url) => {
            if (url) setFallbackSrc(url);
          });
        }}
      />
    </div>
  );
}
