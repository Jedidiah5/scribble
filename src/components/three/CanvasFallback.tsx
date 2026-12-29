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
      {variant === "muscle" ? (
        <p className="px-4 text-center font-sans text-sm text-muted">
          Loading the muscle map…
        </p>
      ) : null}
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
