"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const EXIT_MS = 280;
const DISMISS_PX = 90;

type Props = {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  pending?: boolean;
  /** A card in the middle of the screen, instead of a sheet from the bottom. */
  centered?: boolean;
  /** The content starts with its own heading, so the title is only read aloud. */
  titleHidden?: boolean;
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
  centered = false,
  titleHidden = false,
  onConfirm,
  onCancel,
}: Props) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragFrom = useRef<number | null>(null);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // Stay mounted long enough to slide away.
  useEffect(() => {
    if (open || !mounted) return;
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  const drag = (clientY: number) => {
    if (dragFrom.current == null || !sheetRef.current) return;
    const dy = clientY - dragFrom.current;
    const shift = dy > 0 ? dy : dy * 0.15;
    sheetRef.current.style.transition = "none";
    sheetRef.current.style.translate = `0 ${shift}px`;
  };

  const release = (clientY: number) => {
    if (dragFrom.current == null || !sheetRef.current) return;
    const dy = clientY - dragFrom.current;
    dragFrom.current = null;
    if (dy > DISMISS_PX && !pending) {
      onCancel();
      return;
    }
    sheetRef.current.style.transition = "";
    sheetRef.current.style.translate = "";
  };

  useEffect(() => {
    if (!open) return;
    // Long sheets must open at the top, not at the button.
    cancelRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`sheet-root fixed inset-0 z-[80] flex justify-center p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:items-center ${
        centered ? "items-center" : "items-end"
      }`}
      data-centered={centered || undefined}
      data-closing={!open || undefined}
      inert={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close dialog"
        className="sheet-scrim press-none absolute inset-0 cursor-default bg-black/30"
        onClick={onCancel}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`sheet ${titleHidden ? "sheet-solid" : "liquid liquid-sheet"} max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-[2.25rem] px-6 pb-6 ${
          centered ? "pt-6" : ""
        }`}
      >
        {centered ? null : (
          <div
            className={`sticky top-0 z-[4] -mx-6 flex h-8 touch-none cursor-grab items-center justify-center ${titleHidden ? "bg-card" : ""}`}
            onPointerDown={(event) => {
              dragFrom.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => drag(event.clientY)}
            onPointerUp={(event) => release(event.clientY)}
            onPointerCancel={() => release(dragFrom.current ?? 0)}
          >
            <span className="h-[5px] w-9 rounded-full bg-black/20" />
          </div>
        )}
        <h2 id={titleId} className={titleHidden ? "sr-only" : "font-sans text-2xl font-bold tracking-tight text-ink"}>
          {title}
        </h2>
        <div className="mt-2 font-sans text-[15px] text-muted">{children}</div>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="btn-quiet min-h-13 flex-1 rounded-full px-3 font-sans text-[15px] font-semibold"
          >
            {cancelLabel}
          </button>
          {onConfirm ? (
            <button
              type="button"
              disabled={pending}
              onClick={onConfirm}
              className={`min-h-13 flex-1 rounded-full px-3 font-sans text-[15px] font-semibold text-card disabled:opacity-40 ${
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
