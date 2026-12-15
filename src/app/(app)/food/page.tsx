import { Suspense } from "react";
import { redirect } from "next/navigation";

import { FoodDiary } from "@/components/food/FoodDiary";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

async function FoodPageContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/food");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("kcal_target, protein_g, carbs_g, fat_g")
    .eq("id", user.id)
    .maybeSingle();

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
