"use client";

import { useEffect, useId, useRef } from "react";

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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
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
        className="relative z-10 w-full max-w-md rounded-sm border-[1.5px] border-ink bg-card p-5 shadow-[4px_4px_0_0_var(--ink)]"
      >
        <h2 id={titleId} className="font-hand text-3xl font-bold text-ink">
          {title}
        </h2>
        <div className="mt-3 font-sans text-sm text-ink">{children}</div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
          >
            {cancelLabel}
          </button>
          {onConfirm ? (
            <button
              type="button"
              disabled={pending}
              onClick={onConfirm}
              className={`min-h-11 flex-1 rounded-sm border-[1.5px] border-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40 ${
                tone === "danger" ? "bg-tomato" : "bg-ink"
              }`}
            >
              {pending ? "Working…" : confirmLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
