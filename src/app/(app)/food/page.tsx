import { Suspense } from "react";
import { redirect } from "next/navigation";

import { FoodDiary } from "@/components/food/FoodDiary";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { isGaining } from "@/lib/nutrition/gaining";
import { loadPageUser } from "@/lib/auth/app-user-server";

export const instant = false;

async function FoodPageContent({
  searchParams,
}: {
  searchParams: Promise<{ log?: string; date?: string; find?: string }>;
}) {
  const { user, profile } = await loadPageUser();

  if (!user) {
    redirect("/login?next=/food");
  }

  const params = await searchParams;
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(params.date ?? "") ? params.date : undefined;

  return (
    <FoodDiary
      // A link to another day opens that day, not the one left on screen.
      key={`${startDate ?? "today"} ${params.find ?? ""}`}
      userId={user.id}
      startDate={startDate}
      startLog={params.log === "1"}
      startFind={params.find?.slice(0, 80)}
      gaining={isGaining(profile?.goal)}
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
  searchParams: Promise<{ log?: string; date?: string; find?: string }>;
}) {
  return (
    <Suspense
      fallback={<PageSkeleton label="Loading diary" />}
    >
      <FoodPageContent searchParams={searchParams} />
    </Suspense>
  );
}
