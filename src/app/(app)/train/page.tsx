import { Suspense } from "react";
import { redirect } from "next/navigation";

import { TrainHome } from "@/components/train/TrainHome";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

async function TrainPageContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
