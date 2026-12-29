"use client";

import { useEffect } from "react";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function GlassSheen() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    let frame = 0;
    let pointerX = 28;
    let pointerY = 10;

    const paint = () => {
      frame = 0;
      const scrollShift = clamp(window.scrollY / 18, 0, 36);
      const root = document.documentElement;
      root.style.setProperty("--glass-x", `${pointerX}%`);
      root.style.setProperty(
        "--glass-y",
        `${clamp(pointerY + scrollShift, 0, 100)}%`,
      );
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(paint);
    };

    const onPointer = (event: PointerEvent) => {
      pointerX = clamp((event.clientX / window.innerWidth) * 100, 0, 100);
      pointerY = clamp((event.clientY / window.innerHeight) * 100, 0, 100);
      schedule();
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
