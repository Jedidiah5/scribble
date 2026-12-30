"use client";

import { useEffect, useRef, useState } from "react";

import { createFrameReader } from "@/lib/food/read-barcode";

type Props = {
  onDetected: (barcode: string) => void;
  onCancel: () => void;
};

const LOOK_EVERY_MS = 90;
const HINT_AFTER_MS = 6000;

function cameraMessage(err: unknown): string {
  const name = err instanceof Error ? err.name : "";
  if (name === "NotAllowedError") {
    return "Scribble needs the camera to scan. Allow it in your browser settings, or type the number below.";
  }
  return "The camera did not start. Type the number under the barcode instead.";
}

export function BarcodeScanner({ onDetected, onCancel }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [manual, setManual] = useState("");

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer = 0;
    const hint = window.setTimeout(() => setSlow(true), HINT_AFTER_MS);

    async function start(video: HTMLVideoElement) {
      try {
        const reader = createFrameReader();
        // Handled by the await below. This stops a warning if the camera fails first.
        reader.catch(() => {});
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        // Rejects when the screen closes while it is starting, which is fine.
        await video.play().catch(() => {});
        const read = await reader;

        const look = async () => {
          if (stopped) return;
          // One unreadable frame is normal, so keep looking.
          const code = await read(video).catch(() => null);
          if (stopped) return;
          if (code) {
            stopped = true;
            onDetectedRef.current(code);
            return;
          }
          timer = window.setTimeout(() => void look(), LOOK_EVERY_MS);
        };
        void look();
      } catch (err) {
        if (!stopped) setError(cameraMessage(err));
      }
    }

    void start(video);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearTimeout(hint);
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-2xl bg-ink">
        <video
          ref={videoRef}
          className="aspect-[3/4] w-full object-cover"
          playsInline
          muted
        />
      </div>
      <p className="font-sans text-sm text-muted">
        {slow
          ? "Still looking. Move a little closer and keep the whole barcode in view."
          : "Point at the barcode. Any angle works."}
      </p>
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <label className="block" htmlFor="manual-barcode">
        <span className="font-sans text-sm font-semibold">Or type barcode</span>
        <div className="mt-1 flex gap-2">
          <input
            id="manual-barcode"
            inputMode="numeric"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            className="field min-h-11 flex-1 rounded-2xl px-3"
            placeholder="EAN / UPC"
          />
          <button
            type="button"
            onClick={() => {
              const value = manual.replace(/\D/g, "");
              if (value.length >= 8) onDetected(value);
              else setError("Enter at least 8 digits");
            }}
            className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card"
          >
            Use
          </button>
        </div>
      </label>

      <button
        type="button"
        onClick={onCancel}
        className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
      >
        Cancel
      </button>
    </div>
  );
}
