import { redirect } from "next/navigation";

import { AppShell } from "@/components/shell/AppShell";
import { isProfileOnboarded } from "@/lib/onboarding/profile-complete";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("kcal_target, use_for, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!isProfileOnboarded(profile)) {
    redirect("/onboarding");
  }

  return (
    <AppShell useFor={profile?.use_for ?? "both"}>{children}</AppShell>
  );
}
