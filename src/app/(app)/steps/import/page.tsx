import { Suspense } from "react";

import { StepsImportClient } from "@/components/body/StepsImportClient";

export default function StepsImportPage() {
  return (
    <Suspense
      fallback={
        <p className="font-sans text-sm text-muted">Updating steps…</p>
      }
    >
      <StepsImportClient />
    </Suspense>
  );
}
