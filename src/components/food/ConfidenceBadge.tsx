import { confidenceBadge } from "@/lib/food/types";

export function ConfidenceBadge({ confidence }: { confidence: string }) {
  const label = confidenceBadge(confidence);
  return (
    <span
      className="inline-flex min-h-6 items-center rounded-2xl border border-black/[0.08] bg-fill px-1.5 font-sans text-[10px] font-semibold tracking-wide text-ink"
      title={`Confidence: ${label}`}
    >
      {label}
    </span>
  );
}
