"use client";

import { useEffect } from "react";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function chromiumRefraction(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const chrome = /Chrome|Chromium|Edg|CriOS/.test(ua);
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg/.test(ua);
  return chrome && !safari;
}

export function GlassSheen() {
  useEffect(() => {
    if (chromiumRefraction()) {
      document.documentElement.classList.add("liquid-refract");
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    let frame = 0;
    let pointerX = 28;
    let pointerY = 10;
    let tiltX = 0;
    let tiltY = 0;

    const paint = () => {
      frame = 0;
      const scrollShift = clamp(window.scrollY / 18, 0, 36);
      const root = document.documentElement;
      root.style.setProperty("--glass-x", `${clamp(pointerX + tiltX, 0, 100)}%`);
      root.style.setProperty(
        "--glass-y",
        `${clamp(pointerY + tiltY + scrollShift, 0, 100)}%`,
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

    const onTilt = (event: DeviceOrientationEvent) => {
      tiltX = clamp((event.gamma ?? 0) * 0.6, -18, 18);
      tiltY = clamp((event.beta ?? 0) * 0.25, -14, 14);
      schedule();
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("deviceorientation", onTilt);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
