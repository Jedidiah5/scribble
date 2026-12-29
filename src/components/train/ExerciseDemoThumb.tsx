"use client";

import { useEffect, useRef, useState } from "react";

import type { FigureSex } from "@/lib/train/figure-sex";
import { ExerciseDemo } from "./ExerciseDemo";

let liveThumbs = 0;
const MAX_LIVE_THUMBS = 2;

export function ExerciseDemoThumb({
  clipId,
  shares,
  sex,
}: {
  clipId: string;
  shares: number[];
  sex: FigureSex;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setActive((was) => {
          if (visible && !was && liveThumbs < MAX_LIVE_THUMBS) {
            liveThumbs += 1;
            return true;
          }
          if (!visible && was) {
            liveThumbs = Math.max(0, liveThumbs - 1);
            return false;
          }
          return was;
        });
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      setActive((was) => {
        if (was) liveThumbs = Math.max(0, liveThumbs - 1);
        return false;
      });
    };
  }, []);

  return (
    <div ref={ref} className="h-14 w-14 shrink-0">
      {active ? (
        <ExerciseDemo clipId={clipId} shares={shares} sex={sex} compact />
      ) : (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-fill" aria-hidden="true">
          <svg viewBox="0 0 40 40" className="h-8 w-8">
            <circle cx="20" cy="9" r="5" fill="#8e8e93" />
            <rect x="13" y="16" width="14" height="12" rx="5" fill="#6e6e73" />
            <rect x="15" y="28" width="4" height="8" rx="2" fill="#8e8e93" />
            <rect x="21" y="28" width="4" height="8" rx="2" fill="#8e8e93" />
          </svg>
        </div>
      )}
    </div>
  );
}
