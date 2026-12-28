import { Suspense } from "react";
import { redirect } from "next/navigation";

import { FoodDiary } from "@/components/food/FoodDiary";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";

export const instant = false;

async function FoodPageContent() {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/food");
  }

  const profile = await getServerProfile(user);

  return (
    <FoodDiary
      userId={user.id}
      targets={{
        kcal: profile?.kcal_target != null ? Number(profile.kcal_target) : null,
        protein: profile?.protein_g != null ? Number(profile.protein_g) : null,
        carbs: profile?.carbs_g != null ? Number(profile.carbs_g) : null,
        fat: profile?.fat_g != null ? Number(profile.fat_g) : null,
      }}
    />
  );
}

export default function FoodPage() {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading diary…</p>}
    >
      <FoodPageContent />
    </Suspense>
  );
}
