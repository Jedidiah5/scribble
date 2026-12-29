"use client";

import { useEffect, useRef, useState } from "react";

import { detectWebGL, prefersReducedMotion } from "@/lib/three/runtime";
import { TALKTOFIT_DATA_BASE } from "@/lib/train/exercise-demos";

export function ExerciseDemoCanvas({
  clipId,
  sharesKey,
}: {
  clipId: string;
  sharesKey: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgl] = useState(() => detectWebGL());
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    webgl ? "loading" : "error",
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!webgl || !canvas) return;
    let disposed = false;
    let player: { dispose: () => void; pause: () => void } | null = null;

    void (async () => {
      try {
        const { ExercisePlayer } = await import(
          "@/vendor/talktofit-player/index"
        );
        if (disposed) return;
        const next = new ExercisePlayer(canvas, {
          data: TALKTOFIT_DATA_BASE,
          accent: 0x1d1d1f,
          background: 0xffffff,
        });
        player = next;
        const shares = sharesKey
          .split(",")
          .map((value) => Number(value))
          .filter((value) => Number.isFinite(value));
        const ok = await next.load(clipId, "female", shares);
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
      player?.dispose();
    };
  }, [clipId, sharesKey, webgl]);

  if (!webgl || status === "error") {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl bg-fill px-4 text-center font-sans text-sm text-muted">
        Demo unavailable right now. The steps below still show the movement.
      </div>
    );
  }

  return (
    <div className="relative h-64 overflow-hidden rounded-2xl bg-fill sm:h-72">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ touchAction: "none" }}
        aria-label="3D exercise demo. Drag to turn the figure."
      />
      {status === "loading" ? (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center font-sans text-sm text-muted">
          Loading demo…
        </p>
      ) : null}
    </div>
  );
}
