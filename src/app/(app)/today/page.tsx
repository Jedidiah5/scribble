import { Suspense } from "react";

import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { TodayDashboard } from "@/components/today/TodayDashboard";

export default function TodayPage() {
  return (
    <Suspense
      fallback={<PageSkeleton label="Loading today" />}
    >
      <TodayDashboard />
    </Suspense>
  );
}
