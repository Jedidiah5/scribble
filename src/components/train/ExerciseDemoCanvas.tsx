"use client";

import { useEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "@/lib/three/runtime";
import { TALKTOFIT_DATA_BASE } from "@/lib/train/exercise-demos";
import type { FigureSex } from "@/lib/train/figure-sex";
import { MUSCLE_COLOR } from "@/lib/train/muscle-color";
import { DemoNote } from "./DemoNote";

export function ExerciseDemoCanvas({
  clipId,
  sharesKey,
  sex,
  onReady,
}: {
  clipId: string;
  sharesKey: string;
  sex: FigureSex;
  onReady: (ready: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => onReady(status === "ready"), [onReady, status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let player: { dispose: () => void; pause: () => void } | null = null;
    let lost = false;

    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      if (!disposed && retry < 1) {
        setStatus("loading");
        setRetry((n) => n + 1);
      } else if (!disposed) {
        setStatus("error");
      }
    };
    canvas.addEventListener("webglcontextlost", onLost);

    void (async () => {
      try {
        const { ExercisePlayer } = await import(
          "@/vendor/talktofit-player/index"
        );
        if (disposed) return;
        const next = new ExercisePlayer(canvas, {
          data: TALKTOFIT_DATA_BASE,
          accent: MUSCLE_COLOR,
          background: null,
        });
        player = next;
        const shares = sharesKey
          .split(",")
          .map((value) => Number(value))
          .filter((value) => Number.isFinite(value));
        const ok = await next.load(clipId, sex, shares);
        if (disposed) {
          next.dispose();
          return;
        }
        if (!ok) {
          setStatus("error");
          return;
        }
        if (prefersReducedMotion()) next.pause();
        setStatus("ready");
      } catch {
        if (!disposed) setStatus("error");
      }
    })();

    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      player?.dispose();
      if (lost) {
        /* context restore is handled by remounting via retry */
      }
    };
  }, [clipId, sharesKey, sex, retry]);

  return (
    <div data-scribble-canvas="demo" className="absolute inset-0">
      {status === "error" ? (
        <DemoNote>3D demo unavailable right now</DemoNote>
      ) : (
        <canvas
          key={retry}
          ref={canvasRef}
          className={`relative block h-full w-full transition-opacity duration-300 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
          style={{ touchAction: "none" }}
          aria-label="3D exercise demo. Drag to turn the figure."
        />
      )}
      {status === "loading" ? <DemoNote>Loading 3D…</DemoNote> : null}
    </div>
  );
}
