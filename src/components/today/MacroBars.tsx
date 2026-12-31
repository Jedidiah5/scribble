type BarProps = {
  label: string;
  eaten: number;
  target: number;
  accent: string;
  gaining: boolean;
};

function MacroBar({ label, eaten, target, accent, gaining }: BarProps) {
  const pct =
    target > 0 ? Math.min(100, Math.round((eaten / target) * 100)) : 0;
  const over = !gaining && target > 0 && eaten > target;

  return (
    <div>
      <div className="flex items-baseline justify-between text-[15px] tabular-nums">
        <span className="font-semibold text-ink">{label}</span>
        <span className={over ? "text-tomato" : "text-muted"}>
          {Math.round(eaten)}
          {target > 0 ? ` / ${Math.round(target)} g` : " g"}
        </span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-fill"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} ${pct}%`}
      >
        <div
          className="meter-fill"
          style={{ width: `${pct}%`, backgroundColor: accent }}
        />
      </div>
    </div>
  );
}

export function MacroBars({
  eaten,
  targets,
  gaining,
}: {
  eaten: { protein: number; carbs: number; fat: number };
  targets: { protein: number; carbs: number; fat: number };
  gaining: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <MacroBar
        label="Protein"
        eaten={eaten.protein}
        target={targets.protein}
        accent="#0B0B0C"
        gaining={gaining}
      />
      <MacroBar
        label="Carbs"
        eaten={eaten.carbs}
        target={targets.carbs}
        accent="#6E6E73"
        gaining={gaining}
      />
      <MacroBar
        label="Fat"
        eaten={eaten.fat}
        target={targets.fat}
        accent="#A1A1A6"
        gaining={gaining}
      />
    </div>
  );
}
