"use client";

import dynamic from "next/dynamic";

import { CanvasFallback } from "./CanvasFallback";

const SculpturalHeroCanvas = dynamic(
  () =>
    import("./SculpturalHeroCanvas").then((mod) => mod.SculpturalHeroCanvas),
  {
    ssr: false,
    loading: () => (
      <CanvasFallback variant="hero" className="h-[9.5rem] w-full sm:h-44" />
    ),
  },
);

export function SculpturalHero({ className = "" }: { className?: string }) {
  return (
    <div
      data-scribble-canvas="hero"
      className={`relative mx-auto h-[9.5rem] w-full max-w-sm sm:h-44 ${className}`}
    >
      <SculpturalHeroCanvas />
    </div>
  );
}
