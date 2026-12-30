"use client";

import { useState } from "react";

import { demoForExercise, demoPosterUrl } from "@/lib/train/exercise-demos";
import type { FigureSex } from "@/lib/train/figure-sex";

/**
 * Round still of an exercise with its working muscles coloured. Only ever an
 * image: the 3D player loads when the exercise is opened, never from a list.
 */
export function ExerciseDemoThumb({
  name,
  sex,
  size = 64,
}: {
  name: string;
  sex: FigureSex;
  size?: number;
}) {
  const demo = demoForExercise(name);
  const src = demo ? demoPosterUrl(demo.clipId, sex) : null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-card text-muted ring-1 ring-inset ring-line"
      style={{ width: size, height: size }}
    >
      {src && src !== failedSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover mix-blend-multiply"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          width={size * 0.46}
          height={size * 0.46}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M8 12h8M6 7.5v9M18 7.5v9M3 10v4M21 10v4" />
        </svg>
      )}
    </span>
  );
}
