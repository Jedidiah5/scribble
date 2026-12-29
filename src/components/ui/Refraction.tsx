"use client";

import { useEffect, useId, useState, type RefObject } from "react";

import { canRefract, refractionMap } from "@/lib/ui/refraction";

type Map = { href: string; width: number; height: number };

/** Bends the backdrop at the rim of a `.liquid` element, where supported. */
export function Refraction({
  target,
  radius,
  bezel = 20,
  strength = 56,
}: {
  target: RefObject<HTMLElement | null>;
  radius: number;
  bezel?: number;
  strength?: number;
}) {
  const id = `lens-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [map, setMap] = useState<Map | null>(null);

  useEffect(() => {
    const el = target.current;
    if (!el || !canRefract()) return;
    const observer = new ResizeObserver(() => {
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);
      if (!width || !height) return;
      const href = refractionMap(width, height, radius, bezel);
      if (href) setMap({ href, width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, radius, bezel]);

  useEffect(() => {
    const el = target.current;
    if (!el || !map) return;
    if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) {
      return;
    }
    el.style.setProperty(
      "backdrop-filter",
      `url(#${id}) blur(5px) saturate(180%) brightness(1.06)`,
    );
    return () => {
      el.style.removeProperty("backdrop-filter");
    };
  }, [target, map, id]);

  if (!map) return null;

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      className="pointer-events-none absolute"
    >
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        x="0"
        y="0"
        width={map.width}
        height={map.height}
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={map.href}
          x="0"
          y="0"
          width={map.width}
          height={map.height}
          result="map"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="map"
          scale={strength}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
}
