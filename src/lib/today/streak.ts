/**
 * Food logging streak: days in a row with at least one food. It is worked out
 * from the diary, so filling in a missed day brings the streak straight back.
 */

export type StreakDay = {
  date: string;
  state: "logged" | "missed" | "today" | "ahead";
};

export type Streak = {
  /** Still counts yesterday's run until today ends. */
  current: number;
  loggedToday: boolean;
  /** Monday to Sunday of this week. */
  week: StreakDay[];
  /** One missed day that would join an older run back up. */
  repair: { date: string; days: number } | null;
};

/** A run shorter than this is not worth asking anyone to rescue. */
const MIN_REPAIR_RUN = 2;

/** Noon avoids the hour that clocks change. */
export function shiftDay(date: string, by: number): string {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + by);
  return day.toISOString().slice(0, 10);
}

/** Days in a row that end on `last`, counting back. */
export function runEndingOn(logged: ReadonlySet<string>, last: string): number {
  let days = 0;
  while (logged.has(shiftDay(last, -days))) days += 1;
  return days;
}

export function computeStreak(logged: ReadonlySet<string>, today: string): Streak {
  const loggedToday = logged.has(today);
  const yesterday = shiftDay(today, -1);
  const current = runEndingOn(logged, yesterday) + (loggedToday ? 1 : 0);

  let repair: Streak["repair"] = null;
  if (!logged.has(yesterday)) {
    const before = runEndingOn(logged, shiftDay(today, -2));
    if (before >= MIN_REPAIR_RUN) {
      repair = { date: yesterday, days: before + 1 + (loggedToday ? 1 : 0) };
    }
  }

  const sinceMonday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const week = Array.from({ length: 7 }, (_, i): StreakDay => {
    const date = shiftDay(today, i - sinceMonday);
    if (logged.has(date) && date <= today) return { date, state: "logged" };
    if (date === today) return { date, state: "today" };
    return { date, state: date < today ? "missed" : "ahead" };
  });

  return { current, loggedToday, week, repair };
}

/** The line under the number: what today needs, in plain words. */
export function streakNote(streak: Streak): string {
  if (streak.repair) {
    return `You missed yesterday. Log what you ate to get your ${streak.repair.days}-day streak back.`;
  }
  if (streak.loggedToday) return "Today is in. Come back tomorrow.";
  if (streak.current > 0) return "Log any food today to keep it going.";
  return "Log any food to start one.";
}
