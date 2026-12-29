"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

type Props = {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  pending?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
};

export function PaperDialog({
  open,
  title,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  pending = false,
  onConfirm,
  onCancel,
}: Props) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="scribble-fade fixed inset-0 z-[80] flex items-end justify-center bg-black/30 p-4 pb-[calc(5.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center sm:pb-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default"
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="scribble-sheet relative z-10 w-full max-w-md rounded-3xl border border-black/[0.08] bg-card p-5 shadow-[0_20px_50px_rgba(0,0,0,0.12)]"
      >
        <h2 id={titleId} className="font-sans text-3xl font-semibold tracking-tight text-ink">
          {title}
        </h2>
        <div className="mt-3 font-sans text-sm text-ink">{children}</div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-full border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
          >
            {cancelLabel}
          </button>
          {onConfirm ? (
            <button
              type="button"
              disabled={pending}
              onClick={onConfirm}
              className={`min-h-11 flex-1 rounded-full px-3 font-sans text-sm font-semibold text-card disabled:opacity-40 ${
                tone === "danger" ? "bg-tomato" : "bg-ink"
              }`}
            >
              {pending ? "Working…" : confirmLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
