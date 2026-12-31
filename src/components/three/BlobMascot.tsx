"use client";

import { useEffect, useRef } from "react";

import { mascotMood, type MascotMode } from "@/lib/mascot/mood";
import { Scribble } from "@/lib/mascot/scribble";
import { tapHaptic } from "@/lib/ui/haptics";

/** The box holds the resting ball. The canvas is bigger, so jumps are not cut off. */
const BLEED = 0.4;
const UNITS_TALL = 2.7;

/** The Scribble mascot. Drawn on a plain canvas, no 3D engine. */
export function BlobMascot({
  happiness = 0.5,
  celebrate = false,
  mode = "today",
  onTap,
  className = "relative h-44 w-full sm:h-52",
}: {
  happiness?: number;
  celebrate?: boolean;
  mode?: MascotMode;
  /** Quick taps in a row, and whether that made him dizzy. */
  onTap?: (taps: number, dizzy: boolean) => void;
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palRef = useRef<Scribble | null>(null);
  const mood = mascotMood(mode, happiness);
  const moodRef = useRef(mood);
  const onTapRef = useRef(onTap);
  useEffect(() => {
    onTapRef.current = onTap;
  }, [onTap]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!box || !canvas || !g) return;

    const pal = new Scribble(matchMedia("(prefers-reduced-motion: reduce)").matches);
    palRef.current = pal;
    pal.mood = moodRef.current;
    let width = 0;
    let height = 0;
    let unit = 1;

    const resize = () => {
      const pad = box.clientHeight * BLEED;
      width = box.clientWidth + pad * 2;
      height = box.clientHeight + pad * 2;
      unit = box.clientHeight / UNITS_TALL;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      Object.assign(canvas.style, {
        left: `${-pad}px`,
        top: `${-pad}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    resize();

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
      last = now;
      pal.step(dt);
      g.clearRect(0, 0, width, height);
      pal.draw(g, width / 2, height / 2, unit);
    };
    const start = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    // The browser already pauses frames in a hidden tab. This covers scrolling away.
    const view = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) start();
      else stop();
    });
    view.observe(box);

    let pointer: number | null = null;
    let from = [0, 0] as [number, number];
    let moved = 0;
    const at = (event: PointerEvent): [number, number] => {
      const rect = box.getBoundingClientRect();
      return [
        (event.clientX - rect.left - rect.width / 2) / unit,
        -(event.clientY - rect.top - rect.height / 2) / unit,
      ];
    };
    const onDown = (event: PointerEvent) => {
      pointer = event.pointerId;
      from = at(event);
      moved = 0;
      pal.look(...from);
      pal.hold();
      try {
        box.setPointerCapture(event.pointerId);
      } catch {
        /* capture is optional */
      }
    };
    const onMove = (event: PointerEvent) => {
      const [x, y] = at(event);
      pal.look(x, y);
      if (pointer !== event.pointerId) return;
      moved = Math.max(moved, Math.hypot(x - from[0], y - from[1]));
      if (moved > 0.18) pal.drag(x - from[0], y - from[1]);
    };
    const onEnd = (event: PointerEvent) => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      const seconds = pal.release();
      if (event.type === "pointercancel" || moved > 0.18) return;
      tapHaptic(10);
      pal.tap(seconds, from[0]);
      onTapRef.current?.(pal.quickTaps, pal.eyes === "dizzy");
    };
    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerup", onEnd);
    box.addEventListener("pointercancel", onEnd);

    return () => {
      stop();
      sizes.disconnect();
      view.disconnect();
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerup", onEnd);
      box.removeEventListener("pointercancel", onEnd);
      palRef.current = null;
    };
  }, []);

  useEffect(() => {
    moodRef.current = mood;
    if (palRef.current) palRef.current.mood = mood;
  }, [mood]);

  useEffect(() => {
    const pal = palRef.current;
    if (!pal) return;
    if (mode === "finish") pal.become(celebrate ? "star" : "dumbbell", 3);
    if (celebrate) pal.celebrate();
  }, [celebrate, mode]);

  return (
    <div data-scribble-canvas="blob" className={className}>
      <div
        ref={boxRef}
        role="img"
        aria-label="Scribby, the mascot. Tap him to play."
        className="relative h-full w-full cursor-pointer select-none"
        style={{ touchAction: "pan-y" }}
      >
        <canvas ref={canvasRef} className="pointer-events-none absolute max-w-none" />
      </div>
    </div>
  );
}
