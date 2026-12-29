import type { FigureSex } from "@/lib/train/figure-sex";
import type { MuscleMapGroup } from "@/lib/train/muscle-week";

const IDLE = "#C8C8CE";
const WORKED = "#0B0B0C";

function paint(worked: Set<MuscleMapGroup>, group: MuscleMapGroup): string {
  return worked.has(group) ? WORKED : IDLE;
}

function Figure({
  facing,
  sex,
  worked,
}: {
  facing: "front" | "back";
  sex: FigureSex;
  worked: Set<MuscleMapGroup>;
}) {
  const wide = sex === "female" ? 0.9 : 1;
  const shoulder = 7.6 * wide;
  const hip = sex === "female" ? 6.4 : 5.6;

  return (
    <svg viewBox="0 0 32 58" width="22" height="40" aria-hidden="true">
      <circle cx="16" cy="5" r="3.3" fill={IDLE} />
      {facing === "back" ? (
        <path d="M14.2 3.2h3.6" stroke="#fff" strokeWidth="0.8" />
      ) : null}
      <ellipse
        cx={16 - shoulder}
        cy="12.2"
        rx="2.4"
        ry="1.7"
        fill={paint(worked, "shoulders")}
      />
      <ellipse
        cx={16 + shoulder}
        cy="12.2"
        rx="2.4"
        ry="1.7"
        fill={paint(worked, "shoulders")}
      />
      {facing === "front" ? (
        <path
          d={`M${16 - shoulder + 0.4} 13.4h${(shoulder - 0.4) * 2}l-1.2 10.2h-${(shoulder - 1.6) * 2}z`}
          fill={paint(worked, "chest")}
        />
      ) : (
        <path
          d={`M${16 - shoulder - 0.6} 13.6 Q16 11.2 ${16 + shoulder + 0.6} 13.6 L${16 + hip} 23.5 Q16 21.4 ${16 - hip} 23.5 Z`}
          fill={paint(worked, "back")}
        />
      )}
      <rect
        x={16 - shoulder - 2}
        y="13.4"
        width="2.4"
        height="11"
        rx="1.2"
        fill={facing === "front" ? paint(worked, "biceps") : paint(worked, "triceps")}
      />
      <rect
        x={16 + shoulder - 0.4}
        y="13.4"
        width="2.4"
        height="11"
        rx="1.2"
        fill={facing === "front" ? paint(worked, "biceps") : paint(worked, "triceps")}
      />
      {facing === "front" ? (
        <rect
          x={16 - hip + 0.4}
          y="23.2"
          width={(hip - 0.4) * 2}
          height="7.2"
          rx="2"
          fill={paint(worked, "core")}
        />
      ) : (
        <path
          d={`M${16 - hip} 23 Q16 21.6 ${16 + hip} 23 L${16 + hip + 0.6} 30.4 Q16 32.4 ${16 - hip - 0.6} 30.4 Z`}
          fill={paint(worked, "glutes")}
        />
      )}
      <rect
        x={16 - hip + 0.2}
        y="30.6"
        width="4.4"
        height="13.4"
        rx="2"
        fill={facing === "front" ? paint(worked, "quads") : paint(worked, "hamstrings")}
      />
      <rect
        x={16 + hip - 4.6}
        y="30.6"
        width="4.4"
        height="13.4"
        rx="2"
        fill={facing === "front" ? paint(worked, "quads") : paint(worked, "hamstrings")}
      />
      <rect
        x={16 - hip + 0.7}
        y="43.6"
        width="3.2"
        height="8"
        rx="1.4"
        fill={paint(worked, "calves")}
      />
      <rect
        x={16 + hip - 3.9}
        y="43.6"
        width="3.2"
        height="8"
        rx="1.4"
        fill={paint(worked, "calves")}
      />
    </svg>
  );
}

/** Small front and back figures for the live workout stats strip. */
export function WorkoutBodyThumb({
  sex,
  worked,
}: {
  sex: FigureSex;
  worked: Set<MuscleMapGroup>;
}) {
  return (
    <div className="flex h-12 items-end gap-1" role="group" aria-label="Muscles worked this session">
      <div className="flex flex-col items-center">
        <Figure facing="front" sex={sex} worked={worked} />
        <span className="text-[9px] font-semibold leading-none text-muted">Front</span>
      </div>
      <div className="flex flex-col items-center">
        <Figure facing="back" sex={sex} worked={worked} />
        <span className="text-[9px] font-semibold leading-none text-muted">Back</span>
      </div>
    </div>
  );
}
