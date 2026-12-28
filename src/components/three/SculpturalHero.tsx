"use client";

import dynamic from "next/dynamic";

import { CanvasFallback } from "./CanvasFallback";

const SculpturalHeroCanvas = dynamic(
  () =>
    import("./SculpturalHeroCanvas").then((mod) => mod.SculpturalHeroCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="hero" className="h-28 w-full sm:h-32" />
    ),
  },
);

export function SculpturalHero({ className = "" }: { className?: string }) {
  return (
    <div
      data-scribble-canvas="hero"
      className={`relative mx-auto h-28 w-full max-w-sm sm:h-32 ${className}`}
    >
      <SculpturalHeroCanvas />
    </div>
  );
}
