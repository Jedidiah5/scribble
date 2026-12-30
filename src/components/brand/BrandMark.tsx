type Props = {
  size?: number;
  className?: string;
};

/** The app icon. Drawn by scripts/build-icons.ts from the mascot. */
export function BrandMark({ size = 40, className }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/icon.svg"
      alt=""
      width={size}
      height={size}
      style={{ borderRadius: size * 0.215 }}
      className={className}
    />
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <BrandMark size={28} />
      <span className="wordmark-text font-sans text-xl font-semibold tracking-tight text-ink">
        Scribble
      </span>
    </span>
  );
}
