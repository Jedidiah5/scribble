import { Suspense } from "react";

import { createClient } from "@/lib/supabase/server";

export const instant = false;

function Card({
  title,
  body,
  accent = false,
}: {
  title: string;
  body: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-sm border-[1.5px] border-ink p-5 shadow-[3px_3px_0_0_var(--ink)] ${
        accent ? "bg-kraft/40" : "bg-card"
      }`}
    >
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      <p className="mt-2 font-sans text-sm text-muted">{body}</p>
    </div>
  );
}

async function TodayContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select(
          "display_name, use_for, kcal_target, protein_g, carbs_g, fat_g, target_mode",
        )
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const useFor = profile?.use_for ?? "both";
  const name = profile?.display_name?.trim() || "friend";

  const foodCard = (
    <Card
      key="food"
      title="Food"
      body={`${profile?.kcal_target ?? "—"} kcal · P ${profile?.protein_g ?? "—"} · C ${profile?.carbs_g ?? "—"} · F ${profile?.fat_g ?? "—"}`}
      accent={useFor === "food"}
    />
  );
  const trainCard = (
    <Card
      key="train"
      title="Train"
      body="Log sets when you're ready. Burn figures are estimates."
      accent={useFor === "gym"}
    />
  );

  const stack =
    useFor === "gym"
      ? [trainCard, foodCard]
      : useFor === "food"
        ? [foodCard, trainCard]
        : [foodCard, trainCard];

  return (
    <section className="flex flex-1 flex-col gap-4">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Today
        </p>
        <h1 className="mt-1 font-hand text-4xl font-bold text-ink">
          Hey {name}
        </h1>
        <p className="mt-1 font-sans text-sm text-muted">
          {profile?.target_mode === "dynamic"
            ? "Dynamic targets — earn calories back from training and steps."
            : "Fixed targets — training is already in your allowance."}
        </p>
      </header>
      {stack}
      <Card
        title="Calories left"
        body="Diary totals land here in the food MVP."
      />
    </section>
  );
}

export default function TodayPage() {
  return (
    <Suspense
      fallback={
        <p className="font-sans text-sm text-muted">Loading today…</p>
      }
    >
      <TodayContent />
    </Suspense>
  );
}
