"use client";

type Props = {
  values: number[];
  labels?: string[];
  height?: number;
  className?: string;
};

/** Simple SVG line chart — no chart library. */
export function Sparkline({
  values,
  labels,
  height = 120,
  className = "",
}: Props) {
  if (values.length === 0) {
    return (
      <p className="font-sans text-sm text-muted">No data points yet.</p>
    );
  }

  const width = 320;
  const padX = 8;
  const padY = 12;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const format = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(1);
  const span = max - min || 1;

  const points = values.map((v, i) => {
    const x =
      values.length === 1
        ? width / 2
        : padX + (i / (values.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (v - min) / span) * (height - padY * 2);
    return { x, y, v };
  });

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Progress chart"
      >
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="var(--ink)"
          strokeOpacity={0.2}
          strokeWidth={1}
        />
        <path
          d={path}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={3.5}
            fill="var(--ink)"
          />
        ))}
      </svg>
      <div className="mt-1 flex items-baseline justify-between gap-2 font-sans text-[10px] text-muted">
        <span className="min-w-0 truncate">{labels?.[0] ?? ""}</span>
        <span className="shrink-0 font-semibold tabular-nums text-ink">
          {min === max ? format(max) : `${format(min)} – ${format(max)}`}
        </span>
        <span className="min-w-0 truncate text-right">
          {labels && labels.length > 1 ? labels[labels.length - 1] : ""}
        </span>
      </div>
    </div>
  );
}
