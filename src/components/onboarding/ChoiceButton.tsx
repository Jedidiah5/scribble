"use client";

type Props = {
  selected: boolean;
  onClick: () => void;
  title: string;
  description?: string;
  /** First answer of a question: Scribby can stand on it. */
  first?: boolean;
};

export function ChoiceButton({ selected, onClick, title, description, first }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-scribby={first ? "" : undefined}
      aria-pressed={selected}
      className={`min-h-11 w-full rounded-2xl px-4 py-3 text-left transition-colors ${
        selected
          ? "bg-ink text-card"
          : "surface-inset"
      }`}
    >
      <span className="font-sans text-lg font-semibold tracking-tight">{title}</span>
      {description ? (
        <span className="mt-1 block font-sans text-sm opacity-75">{description}</span>
      ) : null}
    </button>
  );
}
