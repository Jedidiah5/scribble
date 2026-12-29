import { Suspense } from "react";
import { redirect } from "next/navigation";

import { TrainHome } from "@/components/train/TrainHome";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { figureSex } from "@/lib/train/figure-sex";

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

  const profile = await getServerProfile(user);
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
