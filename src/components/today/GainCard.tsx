import Link from "next/link";

import { checkGain, topUpsFor } from "@/lib/nutrition/gaining";
import { lbFromKg } from "@/lib/nutrition/units";

/** Below this there is nothing useful to add. */
const NEARLY_THERE_KCAL = 80;

export function GainCard({
  kcalLeft,
  date,
  weeklyChangeKg,
  planKgWeek,
  units,
}: {
  kcalLeft: number;
  date: string;
  weeklyChangeKg: number | null;
  planKgWeek: number;
  units: string;
}) {
  const ideas = kcalLeft > NEARLY_THERE_KCAL ? topUpsFor(kcalLeft, date) : [];

  return (
    <section className="surface p-5" aria-label="Gaining weight">
      <h2 className="text-xl font-bold tracking-tight text-ink">Gaining weight</h2>
      <p className="mt-1 text-[15px] text-muted">
        {trendNote(weeklyChangeKg, planKgWeek, units)}
      </p>

      {ideas.length > 0 ? (
        <>
          <h3 className="mt-4 text-[15px] font-semibold text-ink">Easy ways to add more today</h3>
          <ul className="mt-1 divide-y divide-line">
            {ideas.map((idea) => (
              <li key={idea.food}>
                <Link
                  href={`/food?log=1&find=${encodeURIComponent(idea.food)}`}
                  className="flex min-h-12 items-center justify-between gap-3 text-[15px]"
                >
                  <span className="min-w-0 text-ink">{idea.label}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-ink">
                    +{idea.kcal} kcal
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-[15px] font-medium text-ink">
          You’ve eaten enough today. Nice work.
        </p>
      )}
    </section>
  );
}

function trendNote(change: number | null, plan: number, units: string): string {
  const show = (kg: number) =>
    units === "imperial"
      ? `${Math.abs(lbFromKg(kg)).toFixed(1)} lb`
      : `${Math.abs(kg).toFixed(1)} kg`;
  const check = checkGain(change, plan);
  if (check === "unknown" || change == null) {
    return "Weigh yourself about once a week on Me, and this will show if you’re eating enough.";
  }
  const moving =
    Math.abs(change) < 0.05
      ? "Your weight is holding steady"
      : `You’re ${change > 0 ? "up" : "down"} about ${show(change)} a week`;
  if (check === "slow") {
    return `${moving}. Your plan is ${show(plan)}, so try eating a bit more each day.`;
  }
  if (check === "fast") {
    return `${moving}. Your plan is ${show(plan)}, so you can ease off a little.`;
  }
  return `${moving}, right on plan.`;
}
