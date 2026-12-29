type Variant = "blob" | "muscle";

const LABEL: Record<Variant, string> = {
  blob: "Scribble blob",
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
      {variant === "blob" ? <BlobMark /> : null}
      {variant === "muscle" ? <MuscleMark /> : null}
    </div>
  );
}

function BlobMark() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full max-h-40" aria-hidden>
      <ellipse cx="60" cy="64" rx="34" ry="32" fill="#1D1D1F" />
      <circle cx="48" cy="58" r="7" fill="#FFFFFF" />
      <circle cx="72" cy="58" r="7" fill="#FFFFFF" />
      <circle cx="49" cy="59" r="3" fill="#000000" />
      <circle cx="73" cy="59" r="3" fill="#000000" />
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
