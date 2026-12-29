"use client";

type Props = {
  selected: boolean;
  onClick: () => void;
  title: string;
  description?: string;
};

export function ChoiceButton({ selected, onClick, title, description }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-11 w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
        selected
          ? "border-ink bg-fill"
          : "border-black/[0.08] bg-card"
      }`}
    >
      <span className="font-sans text-lg font-semibold tracking-tight text-ink">{title}</span>
      {description ? (
        <span className="mt-1 block font-sans text-sm text-muted">{description}</span>
      ) : null}
    </button>
  );
}
