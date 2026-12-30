import { z } from "zod";

const count = z.coerce.number().int().min(0);

export const adminLiveTotalsSchema = z.object({
  total_signups: count,
  signups_today: count,
  active_users_today: count,
  active_users_7d: count,
  total_food_logs: count,
  food_logs_today: count,
  total_workouts: count,
  workouts_today: count,
});

export type AdminLiveTotals = z.infer<typeof adminLiveTotalsSchema>;

export const adminLiveTotalsResponseSchema = adminLiveTotalsSchema.extend({
  updated_at: z.string().min(1),
});

export type AdminLiveTotalsResponse = z.infer<
  typeof adminLiveTotalsResponseSchema
>;

export function parseAdminLiveTotals(value: unknown): AdminLiveTotals {
  const row = Array.isArray(value) ? value[0] : value;
  return adminLiveTotalsSchema.parse(row);
}

export const ADMIN_TOTALS_POLL_MS = 12_000;
