"use client";

import { useEffect, useState } from "react";

type Props = {
  restEndsAt: string | null;
  onClear: () => void;
};

function remainingMs(restEndsAt: string): number {
  return Math.max(0, new Date(restEndsAt).getTime() - Date.now());
}

function formatMmSs(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Rest countdown from absolute end timestamp (survives screen lock). */
export function RestTimer({ restEndsAt, onClear }: Props) {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!restEndsAt) return;

    const id = window.setInterval(() => {
      const ms = remainingMs(restEndsAt);
      setLeft(ms);
      if (ms <= 0) {
        window.clearInterval(id);
        onClear();
      }
    }, 250);

    // First tick after paint — avoids sync setState-in-effect lint.
    const kick = window.setTimeout(() => {
      setLeft(remainingMs(restEndsAt));
    }, 0);

    return () => {
      window.clearInterval(id);
      window.clearTimeout(kick);
    };
  }, [restEndsAt, onClear]);

  if (!restEndsAt || left <= 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-40 px-5">
      <div
        role="timer"
        className="liquid pop pointer-events-auto mx-auto flex h-14 max-w-[23rem] items-center justify-between rounded-full pl-6 pr-1.5"
      >
        <p className="flex items-baseline gap-2.5 text-ink">
          <span className="text-sm font-semibold">Rest</span>
          <span className="text-2xl font-bold tracking-tight tabular-nums">
            {formatMmSs(left)}
          </span>
        </p>
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 rounded-full bg-ink px-5 text-sm font-semibold text-card"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
