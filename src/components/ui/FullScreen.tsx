"use client";

import { createPortal } from "react-dom";

/** Covers the app, tab bar included, for one job at a time. */
export function FullScreen({ label, children }: { label: string; children: React.ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fade-in fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-paper"
    >
      <div className="mx-auto flex min-h-full w-full max-w-lg flex-col px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
        {children}
      </div>
    </div>,
    document.body,
  );
}
