"use client";

import { useState } from "react";

import { demoPosterUrl } from "@/lib/train/exercise-demos";
import { requestDemoPoster } from "@/lib/train/demo-poster-renderer";
import type { FigureSex } from "@/lib/train/figure-sex";

export function ExerciseDemoThumb({
  clipId,
  shares,
  sex,
  shape = "rounded",
  size = 56,
}: {
  clipId: string;
  shares: number[];
  sex: FigureSex;
  shape?: "rounded" | "circle";
  size?: number;
}) {
  const staticSrc = demoPosterUrl(clipId, sex);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);

  return (
    <div
      className={`shrink-0 overflow-hidden bg-fill ${
        shape === "circle" ? "rounded-full" : "rounded-2xl"
      }`}
      style={{ width: size, height: size }}
    >
      {/* Poster stills are local JPEGs, with a shared renderer fallback. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={fallbackSrc ?? staticSrc}
        alt=""
        width={size}
        height={size}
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
