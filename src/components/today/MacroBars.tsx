type BarProps = {
  label: string;
  eaten: number;
  target: number;
  accent: string;
};

function MacroBar({ label, eaten, target, accent }: BarProps) {
  const pct =
    target > 0 ? Math.min(100, Math.round((eaten / target) * 100)) : 0;
  const over = target > 0 && eaten > target;

  return (
    <div>
      <div className="flex items-baseline justify-between font-sans text-sm">
        <span className="font-semibold text-ink">{label}</span>
        <span className={over ? "text-tomato" : "text-muted"}>
          {Math.round(eaten)}
          {target > 0 ? ` / ${Math.round(target)}g` : "g"}
        </span>
      </div>
      <div
        className="mt-1 h-3 overflow-hidden rounded-sm border-[1.5px] border-ink bg-paper"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} ${pct}%`}
      >
        <div
          className="h-full transition-[width] duration-300"
          style={{ width: `${pct}%`, backgroundColor: accent }}
        />
      </div>
    </div>
  );
}

export function MacroBars({
  eaten,
  targets,
}: {
  eaten: { protein: number; carbs: number; fat: number };
  targets: { protein: number; carbs: number; fat: number };
}) {
  return (
    <div className="flex flex-col gap-3">
      <MacroBar
        label="Protein"
        eaten={eaten.protein}
        target={targets.protein}
        accent="var(--tomato)"
      />
      <MacroBar
        label="Carbs"
        eaten={eaten.carbs}
        target={targets.carbs}
        accent="var(--pen)"
      />
      <MacroBar
        label="Fat"
        eaten={eaten.fat}
        target={targets.fat}
        accent="var(--kraft)"
      />
    </div>
  );
}
