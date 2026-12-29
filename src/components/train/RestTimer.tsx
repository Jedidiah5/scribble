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
    <div
      role="timer"
      aria-live="polite"
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t-[1.5px] border-ink bg-fill px-4 py-3 shadow-[0_-2px_0_0_var(--ink)]"
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        <p className="font-sans text-sm font-semibold text-ink">
          Rest ·{" "}
          <span className="font-sans text-2xl font-semibold tracking-tight tabular-nums">
            {formatMmSs(left)}
          </span>
        </p>
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
