"use client";

import dynamic from "next/dynamic";

import { CanvasFallback } from "./CanvasFallback";

const SculpturalHeroCanvas = dynamic(
  () =>
    import("./SculpturalHeroCanvas").then((mod) => mod.SculpturalHeroCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="hero" className="h-24 w-full sm:h-28" />
    ),
  },
);

export function SculpturalHero({ className = "" }: { className?: string }) {
  return (
    <div className={`mx-auto w-full max-w-sm ${className}`}>
      <div
        data-scribble-canvas="hero"
        className="relative h-28 w-full sm:h-32"
      >
        <SculpturalHeroCanvas />
      </div>
      <p className="mt-1 text-center font-sans text-xs text-muted">
        Drag sideways to spin. Swipe up or down to scroll.
      </p>
    </div>
  );
}
