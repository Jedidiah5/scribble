import { Suspense } from "react";
import { redirect } from "next/navigation";

import { TrainHome } from "@/components/train/TrainHome";
import { loadPageUser } from "@/lib/auth/app-user-server";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { showsTraining } from "@/lib/profile/use-for";
import { figureSex } from "@/lib/train/figure-sex";

export const instant = false;

async function TrainPageContent({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const { user, profile } = await loadPageUser();

  if (!user) {
    redirect("/login?next=/train");
  }
  if (!showsTraining(profile?.use_for)) redirect("/today");

  const params = await searchParams;
  return (
    <TrainHome
      userId={user.id}
      autoStart={params.start === "1"}
      initialSex={figureSex(profile?.sex)}
    />
  );
}

export default function TrainPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  return (
    <Suspense
      fallback={<PageSkeleton label="Loading train" />}
    >
      <TrainPageContent searchParams={searchParams} />
    </Suspense>
  );
}
