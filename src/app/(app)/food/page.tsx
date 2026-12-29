import { Suspense } from "react";
import { redirect } from "next/navigation";

import { FoodDiary } from "@/components/food/FoodDiary";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";

export const instant = false;

async function FoodPageContent({
  searchParams,
}: {
  searchParams: Promise<{ log?: string }>;
}) {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/food");
  }

  const profile = await getServerProfile(user);
  const params = await searchParams;

  return (
    <FoodDiary
      userId={user.id}
      startLog={params.log === "1"}
      targets={{
        kcal: profile?.kcal_target != null ? Number(profile.kcal_target) : null,
        protein: profile?.protein_g != null ? Number(profile.protein_g) : null,
        carbs: profile?.carbs_g != null ? Number(profile.carbs_g) : null,
        fat: profile?.fat_g != null ? Number(profile.fat_g) : null,
      }}
    />
  );
}

export default function FoodPage({
  searchParams,
}: {
  searchParams: Promise<{ log?: string }>;
}) {
  return (
    <Suspense
      fallback={<PageSkeleton label="Loading diary" />}
    >
      <FoodPageContent searchParams={searchParams} />
    </Suspense>
  );
}
