import { Suspense } from "react";
import { redirect } from "next/navigation";

import { TrainHome } from "@/components/train/TrainHome";
import { getServerAppUser } from "@/lib/auth/app-user-server";

export const instant = false;

async function TrainPageContent({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/train");
  }

  const params = await searchParams;
  return <TrainHome userId={user.id} autoStart={params.start === "1"} />;
}

export default function TrainPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading train…</p>}
    >
      <TrainPageContent searchParams={searchParams} />
    </Suspense>
  );
}
