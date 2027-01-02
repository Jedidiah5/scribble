import { Suspense } from "react";

import { OpeningScreen } from "@/components/ui/OpeningScreen";
import { TodayDashboard } from "@/components/today/TodayDashboard";

export default function TodayPage() {
  return (
    <Suspense
      fallback={<OpeningScreen label="Loading today" />}
    >
      <TodayDashboard />
    </Suspense>
  );
}
