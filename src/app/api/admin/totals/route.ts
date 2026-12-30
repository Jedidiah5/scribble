import { NextResponse } from "next/server";

import { loadAdminLiveTotals } from "@/lib/admin/load-totals";

export const instant = false;

/** Live admin totals. Totals only — no individual diaries. */
export async function GET() {
  const result = await loadAdminLiveTotals();
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      {
        status: result.status,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return NextResponse.json(
    {
      ...result.totals,
      updated_at: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
