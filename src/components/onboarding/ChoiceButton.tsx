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
      className={`min-h-11 w-full rounded-sm border-[1.5px] px-4 py-3 text-left transition-colors ${
        selected
          ? "border-tomato bg-card shadow-[3px_3px_0_0_var(--tomato)]"
          : "border-ink bg-card shadow-[3px_3px_0_0_var(--ink)]"
      }`}
    >
      <span className="font-display text-lg tracking-wide text-ink">{title}</span>
      {description ? (
        <span className="mt-1 block font-sans text-sm text-muted">{description}</span>
      ) : null}
    </button>
  );
}
