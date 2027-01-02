"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

import { StepsLog } from "@/components/body/StepsLog";
import {
  loadTodaySnapshot,
  readLastSnapshot,
  type TodaySnapshot,
} from "@/lib/today/load-day";
import { markOpened, OpeningScreen } from "@/components/ui/OpeningScreen";
import { PageTitle } from "@/components/ui/PageTitle";
import { isGaining } from "@/lib/nutrition/gaining";
import { showsTraining } from "@/lib/profile/use-for";
import { GainCard } from "./GainCard";
import { MacroBars } from "./MacroBars";
import { StreakCard, StreakChip } from "./StreakCard";
import { TodayBlobHero } from "./TodayBlobHero";

export function TodayDashboard() {
  const [data, setData] = useState<TodaySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** When the server last answered. Scribby waits for it before he comments. */
  const [loadedAt, setLoadedAt] = useState(0);
  const [, startTransition] = useTransition();
  const searchParams = useSearchParams();
  const router = useRouter();
  const toast =
    searchParams.get("steps") === "updated"
      ? "Steps updated from Apple Health"
      : null;

  useEffect(() => {
    if (searchParams.get("steps") !== "updated") return;
    const timer = window.setTimeout(() => {
      router.replace("/today");
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [router, searchParams]);

  const reload = useCallback(() => {
    startTransition(async () => {
      const result = await loadTodaySnapshot();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setData(result.data);
      setLoadedAt(Date.now());
    });
  }, []);

  useEffect(() => {
    let alive = true;
    let fresh = false;
    void readLastSnapshot().then((last) => {
      if (alive && !fresh && last) setData((shown) => shown ?? last);
    });
    loadTodaySnapshot().then((result) => {
      if (!alive) return;
      fresh = true;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setData(result.data);
      setLoadedAt(Date.now());
    });
    return () => {
      alive = false;
    };
  }, []);

  // Coming back to the app refreshes the day, so there is no Refresh button.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  const shown = data != null || error != null;
  useEffect(() => {
    if (shown) markOpened();
  }, [shown]);

  if (!data && !error) {
    return <OpeningScreen label="Loading today" />;
  }

  if (error && !data) {
    return <p className="font-sans text-sm text-tomato">{error}</p>;
  }

  if (!data) return null;

  const { burn, dayTargets, eaten, nudge } = data;
  const foodFirst = data.useFor !== "gym";
  const training = showsTraining(data.useFor);
  const gaining = isGaining(data.goal);

  const caption =
    data.targetMode === "dynamic"
      ? burn.earnedKcal > 0
        ? `Includes ${burn.earnedKcal} earned back from activity`
        : `Activity earns back ${data.eatBackPct}%`
      : training
        ? "Training is already counted"
        : "Your activity is already counted";

  const foodBlock = (
    <div key="food" className="surface p-5">
      <SectionHead
        title="Macros"
        href="/food"
        link="Diary"
        detail={dayTargets.isTrainingDay ? "Training-day carbs" : undefined}
      />
      <div className="mt-4">
        <MacroBars eaten={eaten} targets={dayTargets} gaining={gaining} />
      </div>
    </div>
  );

  const trainBlock = (
    <div key="train" className="surface p-5">
      {training ? (
        <SectionHead title="Activity" href="/train" link="Train" />
      ) : (
        <h2 className="text-xl font-bold tracking-tight text-ink">Activity</h2>
      )}
      <dl className="mt-3 divide-y divide-line text-[15px]">
        {training || data.workoutCount > 0 ? (
          <Row
            label={
              data.workoutCount > 0
                ? `${data.workoutCount} workout${data.workoutCount === 1 ? "" : "s"}`
                : "No workout yet"
            }
            kcal={burn.workoutKcalEst}
          />
        ) : null}
        <Row label="Steps" kcal={burn.stepsKcalEst} />
        <Row label="Total burned, estimated" kcal={burn.outKcalEst} strong />
      </dl>
    </div>
  );

  return (
    <section className="stagger flex flex-1 flex-col gap-4">
      <PageTitle
        detail={`Hey ${data.name}`}
        aside={data.streak && foodFirst ? <StreakChip streak={data.streak} /> : null}
      >
        {titleDate(data.date)}
      </PageTitle>

      {toast ? (
        <p
          role="status"
          className="rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-card"
        >
          {toast}
        </p>
      ) : null}

      <TodayBlobHero
        date={data.date}
        loadedAt={loadedAt}
        facts={{
          tracksFood: foodFirst,
          tracksTraining: training,
          streakDays: data.streak?.current ?? 0,
          loggedToday: data.streak?.loggedToday ?? eaten.kcal > 0,
          daysSinceWorkout: data.daysSinceWorkout ?? null,
        }}
        gaining={gaining}
        kcalLeft={burn.leftKcal}
        kcalAllowance={burn.allowanceKcal}
        caption={caption}
        kcalEaten={eaten.kcal}
        kcalTarget={dayTargets.kcal}
        proteinEaten={eaten.protein}
        proteinTarget={dayTargets.protein}
        steps={data.steps}
        stepsSource={data.stepsSource}
        stepsUpdatedAt={data.stepsUpdatedAt}
      />

      <div className={`grid gap-3 ${training ? "grid-cols-2" : ""}`}>
        <Link
          href="/food?log=1"
          className="inline-flex min-h-14 items-center justify-center rounded-full bg-ink px-3 text-base font-semibold text-card"
        >
          Log food
        </Link>
        {training ? (
          <Link
            href="/train?start=1"
            className="btn-quiet inline-flex min-h-14 items-center justify-center rounded-full px-3 text-base font-semibold"
          >
            Start workout
          </Link>
        ) : null}
      </div>

      {nudge ? (
        <p className="px-1 text-[15px] font-medium text-ink">{nudge}</p>
      ) : null}

      {gaining ? (
        <GainCard
          kcalLeft={burn.leftKcal}
          date={data.date}
          weeklyChangeKg={data.weeklyChangeKg}
          planKgWeek={data.paceKgWeek}
          units={data.units}
        />
      ) : null}

      {data.streak && foodFirst ? <StreakCard streak={data.streak} /> : null}

      {foodFirst ? [foodBlock, trainBlock] : [trainBlock, foodBlock]}

      <StepsLog
        weightKg={data.weightKg}
        heightCm={data.heightCm}
        date={data.date}
        onSaved={reload}
      />

      {error ? <p className="text-sm text-tomato">{error}</p> : null}
    </section>
  );
}

/** Long dates lose the full weekday, so the streak fits on the same line. */
function titleDate(date: string): string {
  const write = (weekday: "long" | "short") =>
    new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
      weekday,
      day: "numeric",
      month: "short",
    });
  const full = write("long");
  return full.length > 14 ? write("short") : full;
}

function SectionHead({
  title,
  detail,
  href,
  link,
}: {
  title: string;
  detail?: string;
  href: string;
  link: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>
        {detail ? <p className="text-sm text-muted">{detail}</p> : null}
      </div>
      <Link
        href={href}
        className="-my-2 -mr-2 inline-flex min-h-11 items-center gap-1 px-2 text-[15px] font-medium text-muted"
      >
        {link}
        <svg
          viewBox="0 0 8 14"
          width="7"
          height="12"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m1.5 1.5 5 5.5-5 5.5" />
        </svg>
      </Link>
    </div>
  );
}

function Row({
  label,
  kcal,
  strong = false,
}: {
  label: string;
  kcal: number;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-3 py-3 last:pb-0 ${
        strong ? "font-semibold text-ink" : "text-muted"
      }`}
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">{Math.round(kcal)} kcal</dd>
    </div>
  );
}
