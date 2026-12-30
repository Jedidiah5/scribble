"use client";

import { getDb } from "@/lib/db/dexie";
import { overlayPending } from "@/lib/db/outbox-rules";
import { pendingIds } from "@/lib/db/sync";
import type { tryCreateClient } from "@/lib/supabase/client";
import { computeStreak, runEndingOn, shiftDay, type Streak } from "./streak";

type Client = NonNullable<ReturnType<typeof tryCreateClient>>;
type LoggedRow = { id: string; date: string };

const PAGE = 1000;

export async function loadLocalStreak(userId: string, today: string): Promise<Streak> {
  const rows = await getDb()
    .foodLogs.where("userId")
    .equals(userId)
    .filter((row) => row.deletedAt == null)
    .toArray();
  return computeStreak(new Set(rows.map((row) => row.date)), today);
}

/** Entries saved or deleted here that the server does not have yet. */
async function unsentDays(userId: string) {
  const rows = await getDb().foodLogs.bulkGet(await pendingIds(userId, "food_logs"));
  return rows.flatMap((row) =>
    row
      ? [{ id: row.id, row: row.deletedAt == null ? { id: row.id, date: row.date } : null }]
      : [],
  );
}

/** Reads back from today, a page at a time, only while the run goes on. */
export async function loadRemoteStreak(
  supabase: Client,
  userId: string,
  today: string,
): Promise<Streak> {
  const unsent = await unsentDays(userId);
  const rows: LoggedRow[] = [];

  for (;;) {
    const { data, error } = await supabase
      .from("food_logs")
      .select("id, date")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .lte("date", today)
      .order("date", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));

    const logged = new Set(overlayPending(rows, unsent).map((row) => row.date));
    const oldest = rows.at(-1)?.date;
    const done = (data?.length ?? 0) < PAGE || !oldest;
    // Anything older than the last row could still be waiting on the next page.
    const runs = [0, 1, 2].map((ago) => {
      const end = shiftDay(today, -ago);
      return shiftDay(end, -runEndingOn(logged, end));
    });
    if (done || runs.every((gap) => gap > oldest)) return computeStreak(logged, today);
  }
}
