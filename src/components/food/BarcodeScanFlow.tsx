"use client";

import { useCallback, useRef, useState } from "react";

import { resolveBarcode } from "@/lib/food/barcode";
import type { FoodSummary } from "@/lib/food/types";
import { BarcodeScanner } from "./BarcodeScanner";
import { ManualLabelForm, type LabelDraft } from "./ManualLabelForm";

type Props = {
  onFood: (food: FoodSummary) => void;
  onCancel: () => void;
};

type Phase =
  | { kind: "scan" }
  | { kind: "looking"; barcode: string }
  | {
      kind: "manual";
      barcode: string;
      message: string;
      draft?: LabelDraft;
    };

/**
 * Scan → local lookup → OFF (once) → ingest, or manual label on miss.
 * Debounces the same barcode for 2s so a continuous detect does not hammer OFF.
 */
export function BarcodeScanFlow({ onFood, onCancel }: Props) {
  const [phase, setPhase] = useState<Phase>({ kind: "scan" });
  const [error, setError] = useState<string | null>(null);
  const lastRef = useRef<{ code: string; at: number } | null>(null);

  const handleDetected = useCallback(async (barcode: string) => {
    const now = Date.now();
    const last = lastRef.current;
    if (last && last.code === barcode && now - last.at < 2000) {
      return;
    }
    lastRef.current = { code: barcode, at: now };

    setError(null);
    setPhase({ kind: "looking", barcode });

    try {
      const result = await resolveBarcode(barcode);
      if (result.status === "local" || result.status === "ingested") {
        onFood(result.food);
        return;
      }
      if (result.status === "manual") {
        setPhase({
          kind: "manual",
          barcode: result.barcode,
          message: result.message,
          draft: result.draft,
        });
        return;
      }
      setError(result.message);
      setPhase({ kind: "scan" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
      setPhase({ kind: "scan" });
    }
  }, [onFood]);

  if (phase.kind === "manual") {
    return (
      <ManualLabelForm
        barcode={phase.barcode}
        message={phase.message}
        draft={phase.draft}
        onCancel={onCancel}
        onSaved={onFood}
      />
    );
  }

  if (phase.kind === "looking") {
    return (
      <div className="flex flex-col gap-3">
        <p className="font-sans text-sm text-muted">
          Looking up {phase.barcode}…
        </p>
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

  return (
    <div className="flex flex-col gap-3">
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      <BarcodeScanner
        onDetected={(code) => {
          void handleDetected(code);
        }}
        onCancel={onCancel}
      />
    </div>
  );
}
