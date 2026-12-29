"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarcodeFormat,
  BrowserMultiFormatOneDReader,
} from "@zxing/browser";

type Props = {
  onDetected: (barcode: string) => void;
  onCancel: () => void;
};

function supportsBarcodeDetector(): boolean {
  return typeof window !== "undefined" && typeof window.BarcodeDetector === "function";
}

/** DecodeHintType.POSSIBLE_FORMATS — product 1D only (no QR/MicroQR warn spam). */
const HINT_POSSIBLE_FORMATS = 2;

function productBarcodeHints(): Map<number, BarcodeFormat[]> {
  const hints = new Map<number, BarcodeFormat[]>();
  hints.set(HINT_POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
  ]);
  return hints;
}

async function playVideoQuietly(video: HTMLVideoElement) {
  try {
    await video.play();
  } catch {
    // AbortError when React Strict Mode remounts or stream is replaced — ignore.
  }
}

export function BarcodeScanner({ onDetected, onCancel }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const stoppedRef = useRef(false);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    stoppedRef.current = false;
    let stream: MediaStream | null = null;
    let raf = 0;
    let detector: BarcodeDetector | null = null;
    let zxingControls: { stop: () => void } | null = null;
    const videoEl = videoRef.current;

    async function start() {
      const video = videoRef.current;
      if (!video) return;

      try {
        if (supportsBarcodeDetector()) {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          });
          if (stoppedRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          video.srcObject = stream;
          await playVideoQuietly(video);

          detector = new BarcodeDetector({
            formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
          });

          const tick = async () => {
            if (stoppedRef.current || !videoRef.current || !detector) return;
            try {
              const codes = await detector.detect(videoRef.current);
              const value = codes[0]?.rawValue?.replace(/\D/g, "");
              if (value && value.length >= 8) {
                stoppedRef.current = true;
                onDetectedRef.current(value);
                return;
              }
            } catch {
              // keep scanning
            }
            raf = window.requestAnimationFrame(() => {
              void tick();
            });
          };
          raf = window.requestAnimationFrame(() => {
            void tick();
          });
          return;
        }

        // iPhone / unsupported: 1D-only ZXing (no QR family → no MicroQR warn spam)
        const reader = new BrowserMultiFormatOneDReader(productBarcodeHints());
        zxingControls = await reader.decodeFromConstraints(
          {
            audio: false,
            video: { facingMode: { ideal: "environment" } },
          },
          video,
          (result, err) => {
            if (stoppedRef.current) return;
            // Continuous scan: NotFound / Format are normal every frame
            if (err || !result) return;
            const value = result.getText().replace(/\D/g, "");
            if (value.length >= 8) {
              stoppedRef.current = true;
              zxingControls?.stop();
              onDetectedRef.current(value);
            }
          },
        );
      } catch (err) {
        if (stoppedRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Camera permission denied or unavailable",
        );
      }
    }

    void start();

    return () => {
      stoppedRef.current = true;
      window.cancelAnimationFrame(raf);
      zxingControls?.stop();
      stream?.getTracks().forEach((t) => t.stop());
      if (videoEl) videoEl.srcObject = null;
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-ink">
        <video
          ref={videoRef}
          className="aspect-[3/4] w-full object-cover"
          playsInline
          muted
        />
      </div>
      <p className="font-sans text-sm text-muted">
        Point at a barcode. Uses BarcodeDetector when available, otherwise ZXing
        (needed on iPhone).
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
            className="min-h-11 flex-1 rounded-2xl border border-black/[0.08] bg-card px-3"
            placeholder="EAN / UPC"
          />
          <button
            type="button"
            onClick={() => {
              const value = manual.replace(/\D/g, "");
              if (value.length >= 8) onDetected(value);
              else setError("Enter at least 8 digits");
            }}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card"
          >
            Use
          </button>
        </div>
      </label>

      <button
        type="button"
        onClick={onCancel}
        className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
      >
        Cancel
      </button>
    </div>
  );
}
