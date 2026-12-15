import { Suspense } from "react";

import { TrainHome } from "@/components/train/TrainHome";

export const instant = false;

export default function TrainPage() {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading train…</p>}
    >
      <TrainHome />
    </Suspense>
  );
}
