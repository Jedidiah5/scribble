"use client";

type Props = {
  value: string;
  unit: string;
  onChange: (value: string) => void;
};

/** Whole steps, with a half below one: half a biscuit, then 1, 2, 3. */
export function stepCount(value: string, by: 1 | -1): string {
  const now = Number(value);
  if (!(now > 0)) return "1";
  if (by === 1) return String(now < 1 ? 1 : Math.floor(now) + 1);
  return String(now <= 1 ? 0.5 : Math.ceil(now) - 1);
}

export function CountStepper({ value, unit, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <StepButton label={`One fewer ${unit}`} onClick={() => onChange(stepCount(value, -1))}>
        <path d="M3 9h12" />
      </StepButton>
      <label className="flex min-w-0 flex-1 items-baseline justify-center gap-2">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={`How many ${unit}`}
          value={value}
          onFocus={(event) => event.target.select()}
          onChange={(event) => onChange(event.target.value.replace(",", "."))}
          className="min-h-11 w-16 bg-transparent text-center text-3xl font-bold tracking-tight tabular-nums text-ink"
        />
        <span className="truncate text-[17px] font-medium text-muted">{unit}</span>
      </label>
      <StepButton label={`One more ${unit}`} onClick={() => onChange(stepCount(value, 1))}>
        <path d="M9 3v12M3 9h12" />
      </StepButton>
    </div>
  );
}

function StepButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-card"
    >
      <svg
        viewBox="0 0 18 18"
        width="18"
        height="18"
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        {children}
      </svg>
    </button>
  );
}
