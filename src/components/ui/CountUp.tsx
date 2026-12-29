"use client";

import { useEffect, useRef } from "react";

const DURATION_MS = 900;

const format = (value: number) => Math.round(value).toLocaleString("en-GB");

/** Rolls to a new number. Writes to the DOM so it never re-renders the page. */
export function CountUp({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = shown.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = value;
      el.textContent = format(value);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
      shown.current = from + (value - from) * (1 - (1 - t) ** 4);
      el.textContent = format(shown.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={className}>
      <span className="sr-only">{format(value)}</span>
      <span ref={ref} aria-hidden="true" suppressHydrationWarning>
        {format(0)}
      </span>
    </span>
  );
}
