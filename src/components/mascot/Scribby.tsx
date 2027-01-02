"use client";

import { useEffect, useRef } from "react";

import { Scribble } from "@/lib/mascot/scribble";

/** Scribby on his own, for screens that wait or listen. `onFrame` can move his eyes. */
export function Scribby({
  size,
  onFrame,
  label,
}: {
  /** Width of the ball in pixels. The canvas is bigger, so a hop is not cut off. */
  size: number;
  onFrame?: (pal: Scribble, seconds: number) => void;
  label?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(onFrame);
  useEffect(() => {
    frameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const pal = new Scribble(matchMedia("(prefers-reduced-motion: reduce)").matches);
    pal.mood = "steady";
    pal.shadow = true;
    const box = size * 1.6;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(box * ratio);
    g.scale(ratio, ratio);
    let frame = 0;
    let first = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      first ||= now;
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
      last = now;
      frameRef.current?.(pal, (now - first) / 1000);
      pal.step(dt);
      g.clearRect(0, 0, box, box);
      pal.draw(g, box / 2, box * 0.47, size / 2);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size * 1.6, height: size * 1.6 }}
      className="-my-3 shrink-0"
    />
  );
}
