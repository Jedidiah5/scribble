"use client";

/** Pick one of a few, with a tick on the current one. */
export function PickList<T extends string>({
  title,
  detail,
  options,
  value,
  onPick,
}: {
  title: string;
  detail?: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onPick: (id: T) => void;
}) {
  return (
    <section>
      <h2 className="text-2xl font-bold tracking-[-0.035em] text-ink">{title}</h2>
      {detail ? <p className="mt-1 text-[15px] text-muted">{detail}</p> : null}
      <div role="group" aria-label={title} className="mt-2 divide-y divide-line">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === value}
            onClick={() => onPick(option.id)}
            className="press-none flex min-h-14 w-full items-center justify-between text-left text-[17px] font-medium text-ink"
          >
            {option.label}
            {option.id === value ? (
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m4 10.5 4 4 8-9" />
              </svg>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}
