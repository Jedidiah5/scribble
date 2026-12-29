/** Shared SVG refraction used by Chromium `backdrop-filter: url(#...)`. */
export function LiquidGlassFilter() {
  return (
    <svg
      className="liquid-glass-filter"
      aria-hidden="true"
      focusable="false"
    >
      <filter
        id="scribble-liquid"
        x="-8%"
        y="-8%"
        width="116%"
        height="116%"
        colorInterpolationFilters="sRGB"
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.012 0.018"
          numOctaves="2"
          seed="7"
          result="noise"
        />
        <feGaussianBlur in="noise" stdDeviation="1.1" result="soft" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="soft"
          scale="18"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
}
