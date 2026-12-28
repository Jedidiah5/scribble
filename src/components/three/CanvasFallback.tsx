type Variant = "hero" | "rings" | "muscle";

const LABEL: Record<Variant, string> = {
  hero: "Scribble sculpture",
  rings: "Daily progress rings",
  muscle: "Muscle map",
};

export function CanvasFallback({
  variant,
  className = "",
}: {
  variant: Variant;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center ${className}`}
      role="img"
      aria-label={LABEL[variant]}
    >
      {variant === "hero" ? <HeroMark /> : null}
      {variant === "rings" ? <RingsMark /> : null}
      {variant === "muscle" ? <MuscleMark /> : null}
    </div>
  );
}

function HeroMark() {
  return (
    <svg viewBox="0 0 160 120" className="h-full w-full max-h-40" aria-hidden>
      <ellipse cx="80" cy="62" rx="46" ry="28" fill="none" stroke="#D2D2D7" strokeWidth="1.5" />
      <ellipse
        cx="80"
        cy="62"
        rx="34"
        ry="20"
        fill="none"
        stroke="#6E6E73"
        strokeWidth="1.25"
        transform="rotate(-18 80 62)"
      />
      <path
        d="M46 64c8-22 60-22 68 0-8 18-60 18-68 0Z"
        fill="#1D1D1F"
      />
      <path
        d="M58 62c6-12 38-12 44 0-6 10-38 10-44 0Z"
        fill="#F5F5F7"
      />
    </svg>
  );
}

function RingsMark() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full max-h-40" aria-hidden>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#E5E5EA" strokeWidth="8" />
      <circle
        cx="60"
        cy="60"
        r="46"
        fill="none"
        stroke="#1D1D1F"
        strokeWidth="8"
        strokeDasharray="180 289"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
      />
      <circle cx="60" cy="60" r="32" fill="none" stroke="#E5E5EA" strokeWidth="7" />
      <circle
        cx="60"
        cy="60"
        r="32"
        fill="none"
        stroke="#000000"
        strokeWidth="7"
        strokeDasharray="90 201"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
      />
      <circle cx="60" cy="60" r="19" fill="none" stroke="#E5E5EA" strokeWidth="6" />
      <circle
        cx="60"
        cy="60"
        r="19"
        fill="none"
        stroke="#6E6E73"
        strokeWidth="6"
        strokeDasharray="50 119"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
      />
      <circle cx="60" cy="60" r="10" fill="#F5F5F7" stroke="#D2D2D7" />
    </svg>
  );
}

function MuscleMark() {
  return (
    <svg viewBox="0 0 80 140" className="h-full w-full max-h-48" aria-hidden>
      <circle cx="40" cy="16" r="10" fill="#E5E5EA" />
      <rect x="28" y="30" width="24" height="28" rx="10" fill="#D2D2D7" />
      <rect x="32" y="58" width="16" height="22" rx="7" fill="#F5F5F7" stroke="#D2D2D7" />
      <rect x="14" y="32" width="12" height="36" rx="6" fill="#E5E5EA" />
      <rect x="54" y="32" width="12" height="36" rx="6" fill="#E5E5EA" />
      <rect x="28" y="82" width="10" height="40" rx="5" fill="#D2D2D7" />
      <rect x="42" y="82" width="10" height="40" rx="5" fill="#D2D2D7" />
    </svg>
  );
}
