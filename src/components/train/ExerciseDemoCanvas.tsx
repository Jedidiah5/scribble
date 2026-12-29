"use client";

import { useEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "@/lib/three/runtime";
import { TALKTOFIT_DATA_BASE } from "@/lib/train/exercise-demos";
import type { FigureSex } from "@/lib/train/figure-sex";

export function ExerciseDemoCanvas({
  clipId,
  sharesKey,
  sex,
  compact = false,
}: {
  clipId: string;
  sharesKey: string;
  sex: FigureSex;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);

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
          accent: 0x1d1d1f,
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
  }, [clipId, sharesKey, sex, compact, retry]);

  const frame = compact ? "h-14 w-14" : "h-64 sm:h-72";

  if (status === "error") {
    return (
      <div
        className={`flex ${compact ? "h-14 w-14" : "h-64"} items-center justify-center rounded-2xl bg-fill px-1 text-center font-sans text-[10px] text-muted`}
      >
        {compact ? "Demo" : "Demo unavailable right now. The steps below still show the movement."}
      </div>
    );
  }

  return (
    <div
      data-scribble-canvas="demo"
      className={`relative ${frame} overflow-hidden rounded-2xl bg-fill`}
    >
      <canvas
        key={retry}
        ref={canvasRef}
        className="block h-full w-full"
        style={{ touchAction: compact ? "pan-y" : "none" }}
        aria-label="3D exercise demo. Drag to turn the figure."
      />
      {status === "loading" ? (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center font-sans text-sm text-muted">
          {compact ? "" : "Loading demo…"}
        </p>
      ) : null}
    </div>
  );
}
