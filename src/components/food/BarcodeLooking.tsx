"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Scribby } from "@/components/mascot/Scribby";
import { FullScreen } from "@/components/ui/FullScreen";

const SWEEP_SECONDS = 1.5;
const SLOW_MS = 3500;

/** Scribby reads along the barcode while the product is looked up. */
export function BarcodeLooking({ barcode, onCancel }: { barcode: string; onCancel: () => void }) {
  const bars = useRef<HTMLDivElement>(null);
  const [slow, setSlow] = useState(false);
  // Drawn from the number itself, so every product looks different.
  const widths = useMemo(
    () => [...barcode.padEnd(12, "0")].slice(0, 13).flatMap((digit) => [2 + (Number(digit) % 5), 2 + (Number(digit) % 3)]),
    [barcode],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <FullScreen label="Finding your food">
      <div className="flex flex-1 flex-col items-center justify-center">
        <Scribby
          size={92}
          onFrame={(pal, seconds) => {
            if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const at = 0.5 - Math.cos((seconds / SWEEP_SECONDS) * Math.PI * 2) / 2;
            pal.look((at - 0.5) * 2.6, 1.1);
            const lines = bars.current?.children;
            if (!lines) return;
            for (let i = 0; i < lines.length; i++) {
              const near = Math.abs(i / (lines.length - 1) - at);
              (lines[i] as HTMLElement).style.opacity = String(Math.max(0.16, 1 - near * 3.2));
            }
          }}
        />
        <div ref={bars} aria-hidden="true" className="flex h-[84px] items-start gap-1">
          {widths.map((width, i) => (
            <i key={i} className="rounded-[1px] bg-ink" style={{ width, height: i % 9 === 0 ? 84 : 72 }} />
          ))}
        </div>
        <p role="status" className="mt-8 text-2xl font-bold tracking-[-0.03em] text-ink">
          {slow ? "Still looking" : "Finding your food"}
        </p>
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="btn-quiet min-h-14 w-full rounded-full text-base font-semibold"
      >
        Cancel
      </button>
    </FullScreen>
  );
}
