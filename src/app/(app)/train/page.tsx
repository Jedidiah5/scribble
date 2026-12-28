import { Suspense } from "react";
import { redirect } from "next/navigation";

import { TrainHome } from "@/components/train/TrainHome";
import { getServerAppUser } from "@/lib/auth/app-user-server";

export const instant = false;

async function TrainPageContent() {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/train");
  }

  return <TrainHome userId={user.id} />;
}

export default function TrainPage() {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading train…</p>}
    >
      <TrainPageContent />
    </Suspense>
  );
}
