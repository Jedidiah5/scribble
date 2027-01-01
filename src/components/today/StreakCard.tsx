import Link from "next/link";

import { CountUp } from "@/components/ui/CountUp";
import { streakNote, type Streak, type StreakDay } from "@/lib/today/streak";

const weekday = (date: string, style: "narrow" | "long") =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: style });

const CARD_ID = "streak";

/** The flame and the number, next to the date. Opens the week further down. */
export function StreakChip({ streak }: { streak: Streak }) {
  if (streak.current < 1) return null;
  return (
    <button
      type="button"
      aria-label={`${streak.current} day streak. ${streakNote(streak)} Show the week`}
      onClick={() =>
        document.getElementById(CARD_ID)?.scrollIntoView({
          block: "center",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })
      }
      className="-my-1 flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-card pl-3 pr-3.5 text-lg font-bold tabular-nums text-ink"
    >
      <Flame lit={streak.loggedToday} size={20} />
      {streak.current}
    </button>
  );
}

export function StreakCard({ streak }: { streak: Streak }) {
  return (
    <section id={CARD_ID} className="surface scroll-mt-20 p-5" aria-label="Logging streak">
      <div className="flex items-center gap-4">
        <Flame lit={streak.loggedToday} />
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight tabular-nums text-ink">
            <CountUp value={streak.current} /> day streak
          </h2>
          <p className="text-sm text-muted">{streakNote(streak)}</p>
        </div>
      </div>

      {streak.repair ? (
        <Link
          href={`/food?date=${streak.repair.date}&log=1`}
          className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-[15px] font-semibold text-card"
        >
          Log yesterday’s food
        </Link>
      ) : null}

      <ol className="mt-4 grid grid-cols-7 text-center">
        {streak.week.map((day) => (
          <Day key={day.date} day={day} />
        ))}
      </ol>
    </section>
  );
}

const MARK: Record<StreakDay["state"], string> = {
  logged: "bg-ink text-card",
  today: "border-2 border-ink",
  missed: "bg-fill",
  ahead: "border border-line",
};

const SAYS: Record<StreakDay["state"], string> = {
  logged: "logged",
  today: "today, not logged yet",
  missed: "missed, tap to fill it in",
  ahead: "still to come",
};

function Day({ day }: { day: StreakDay }) {
  const label = `${weekday(day.date, "long")}, ${SAYS[day.state]}`;
  const face = (
    <>
      <span className="text-xs font-medium text-muted" aria-hidden="true">
        {weekday(day.date, "narrow")}
      </span>
      <span className={`grid size-8 place-items-center rounded-full ${MARK[day.state]}`}>
        {day.state === "logged" ? (
          <svg
            viewBox="0 0 14 14"
            width="14"
            height="14"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m2.5 7.5 3 3 6-7" />
          </svg>
        ) : null}
      </span>
    </>
  );
  const box = "flex min-h-14 flex-col items-center justify-center gap-1.5";

  return (
    <li>
      {day.state === "ahead" ? (
        <div className={box} role="img" aria-label={label}>
          {face}
        </div>
      ) : (
        <Link href={`/food?date=${day.date}`} className={box} aria-label={label}>
          {face}
        </Link>
      )}
    </li>
  );
}

/** Filled once today is logged, an outline until then. */
function Flame({ lit, size = 34 }: { lit: boolean; size?: number }) {
  return (
    <svg
      viewBox="0 0 32 36"
      width={size}
      height={Math.round(size * 1.125)}
      aria-hidden="true"
      className="shrink-0 text-ink"
      fill={lit ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinejoin="round"
    >
      <path d="M16.5 2.5c1 5.2-2 7.8-4.6 11-.9-1.3-1.3-2.6-1.3-4.2C6.400 12.600 3 17 3 22.300 3 29 8.700 33.500 16 33.500S29 29 29 22.300c0-8-7.500-12-12.500-19.800Z" />
      {lit ? (
        <path
          d="M16 29.500c-3 0-5-1.900-5-4.500 0-2.900 2.600-4.300 4.300-7.200 2.900 2.300 5.700 4.300 5.700 7.200 0 2.600-2 4.500-5 4.500Z"
          fill="var(--card)"
          stroke="none"
        />
      ) : null}
    </svg>
  );
}
