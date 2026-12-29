"use client";

import { tapHaptic } from "@/lib/ui/haptics";

type Option<T extends string> = { id: T; label: string };

/** iOS-style switcher. One thumb slides between the options. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  onCard = false,
  className = "",
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (next: T) => void;
  label: string;
  onCard?: boolean;
  className?: string;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={`relative grid rounded-full p-1 ${
        onCard ? "bg-fill" : "bg-[#e6e6ea]"
      } ${className}`}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      <span
        aria-hidden="true"
        className="segmented-thumb absolute inset-y-1 left-1 rounded-full bg-card"
        style={{
          width: `calc((100% - 0.5rem) / ${options.length})`,
          transform: `translate3d(${index * 100}%, 0, 0)`,
        }}
      />
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          onClick={() => {
            if (option.id === value) return;
            tapHaptic(8);
            onChange(option.id);
          }}
          className={`relative min-h-11 truncate rounded-full px-1 text-sm font-semibold ${
            option.id === value ? "text-ink" : "text-muted"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
