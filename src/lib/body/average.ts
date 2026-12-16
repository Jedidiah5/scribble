/**
 * Rolling 7-day weight average (inclusive of asOfDate).
 * One value per calendar day (latest if multiple); days without a reading are skipped.
 */

export type DatedValue = { date: string; value: number };

function addDaysISO(dateISO: string, delta: number): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

/** Keep the chronologically last reading for each date. */
export function latestPerDay(rows: DatedValue[]): DatedValue[] {
  const map = new Map<string, DatedValue>();
  for (const row of rows) {
    const prev = map.get(row.date);
    if (!prev) {
      map.set(row.date, row);
      continue;
    }
    // Caller should pass ascending; last write wins when same date appears twice.
    map.set(row.date, row);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Average of daily weight readings in [asOfDate − 6, asOfDate].
 * Returns null when there are no readings in the window.
 */
export function sevenDayWeightAverage(
  rows: DatedValue[],
  asOfDate: string,
): number | null {
  const start = addDaysISO(asOfDate, -6);
  const inWindow = rows.filter((r) => r.date >= start && r.date <= asOfDate);
  const daily = latestPerDay(inWindow);
  if (daily.length === 0) return null;
  const sum = daily.reduce((acc, r) => acc + r.value, 0);
  return sum / daily.length;
}
