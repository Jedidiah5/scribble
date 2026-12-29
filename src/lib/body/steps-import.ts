import { z } from "zod";

export const APPLE_HEALTH_SOURCE = "apple-health";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const stepsImportQuerySchema = z.object({
  count: z.coerce
    .number()
    .int("Steps must be a whole number")
    .min(0)
    .max(100_000),
  date: isoDate.optional(),
  source: z.string().trim().max(40).optional(),
});

export type StepsImportQuery = {
  count: number;
  date: string;
  source: string;
};

export function localISODate(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseStepsImportQuery(
  raw: {
    count?: string | string[] | null;
    date?: string | string[] | null;
    source?: string | string[] | null;
  },
  today = localISODate(),
): { ok: true; value: StepsImportQuery } | { ok: false; error: string } {
  const count = Array.isArray(raw.count) ? raw.count[0] : raw.count;
  const date = Array.isArray(raw.date) ? raw.date[0] : raw.date;
  const source = Array.isArray(raw.source) ? raw.source[0] : raw.source;
  const parsed = stepsImportQuerySchema.safeParse({
    count,
    date: date || undefined,
    source: source || undefined,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid steps import",
    };
  }
  return {
    ok: true,
    value: {
      count: parsed.data.count,
      date: parsed.data.date ?? today,
      source: parsed.data.source?.trim() || APPLE_HEALTH_SOURCE,
    },
  };
}

/** Replace the day's count. Never add the incoming value to what is stored. */
export function overwriteDailySteps(
  _existing: number | null,
  incoming: number,
): number {
  return incoming;
}

export function appleHealthImportUrl(
  origin: string,
  countToken = "STEPS",
  dateToken = "DATE",
): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/steps/import?count=${countToken}&date=${dateToken}&source=${APPLE_HEALTH_SOURCE}`;
}
