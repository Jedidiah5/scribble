import { Suspense } from "react";

import { TodayDashboard } from "@/components/today/TodayDashboard";

export default function TodayPage() {
  return (
    <Suspense
      fallback={
        <p className="font-sans text-sm text-muted">Loading today…</p>
      }
    >
      <TodayDashboard />
    </Suspense>
  );
}
