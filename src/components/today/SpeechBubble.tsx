"use client";

import { useEffect, useRef } from "react";

import type { Remark } from "@/lib/mascot/remarks";
import { noise } from "@/lib/mascot/shapes";

type Corner = [number, number];

const RADIUS = 24;
const TAIL = 15;
const REDRAW_MS = 170;
const REDRAWS = 6;

/** A rounded box with a tail in the middle of its bottom edge. */
function corners(w: number, h: number): { points: Corner[]; tail: number } {
  const r = Math.min(RADIUS, h / 2);
  const points: Corner[] = [];
  const arc = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 5; i++) {
      const angle = from + (i / 5) * (Math.PI / 2);
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
    }
  };
  const side = (x1: number, y1: number, x2: number, y2: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 26));
    for (let i = 1; i < n; i++) points.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
  };
  const mid = w / 2;
  arc(w - r, r, -Math.PI / 2);
  side(w, r, w, h - r);
  arc(w - r, h - r, 0);
  side(w - r, h, mid + 11, h);
  const tail = points.length;
  points.push([mid + 10, h], [mid - 3, h + TAIL], [mid - 9, h]);
  side(mid - 9, h, r, h);
  arc(r, h - r, Math.PI / 2);
  side(0, h - r, 0, r);
  arc(r, r, Math.PI);
  side(r, 0, w - r, 0);
  return { points, tail };
}

/** Soft corners everywhere except the tail. `wobble` is how far the pen strays. */
function penLine(w: number, h: number, seed: number, wobble: number): string {
  const { points, tail } = corners(w, h);
  const shaken = points.map(([x, y], i): Corner =>
    i === tail + 1 ? [x, y] : [x + noise(i, seed) * wobble, y + noise(i, seed + 40) * wobble],
  );
  const steps = shaken.map((here, i) => {
    const next = shaken[(i + 1) % shaken.length]!;
    const middle = [(here[0] + next[0]) / 2, (here[1] + next[1]) / 2];
    if (i === 0) return `M${middle}`;
    return i >= tail && i <= tail + 2 ? `L${here}` : `Q${here} ${middle}`;
  });
  return `${steps.join("")}Z`;
}

/** Drawn in the same shaky ink line as the mascot, and redrawn while it shows. */
export function SpeechBubble({ remark, open }: { remark: Remark | null; open: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const thick = useRef<SVGPathElement>(null);
  const thin = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !remark || !open) return;
    let seed = 0;
    const draw = () => {
      const { offsetWidth: w, offsetHeight: h } = el;
      thick.current?.setAttribute("d", penLine(w, h, seed, 1.3));
      thin.current?.setAttribute("d", penLine(w, h, seed + 7, 2.6));
      seed = (seed + 1) % REDRAWS;
    };
    draw();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(draw, REDRAW_MS);
    return () => window.clearInterval(timer);
  }, [remark, open]);

  return (
    <div role="status" className="pointer-events-none absolute -inset-x-8 bottom-[calc(100%-34px)] z-10 flex justify-center">
      {remark ? (
        <div
          ref={box}
          data-open={open || undefined}
          className="speech relative w-max max-w-full px-5 pb-3.5 pt-3 text-center"
        >
          <svg className="absolute inset-0 -z-10 size-full overflow-visible" aria-hidden="true">
            <path ref={thick} fill="var(--card)" stroke="var(--ink)" strokeWidth="3.4" strokeLinejoin="round" />
            <path ref={thin} fill="none" stroke="var(--ink)" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
          {remark.fact ? (
            <p className="text-[13px] font-semibold tabular-nums text-muted">{remark.fact}</p>
          ) : null}
          <p className="text-balance text-[15.5px] font-semibold leading-tight text-ink">
            {remark.text}
          </p>
        </div>
      ) : null}
    </div>
  );
}
