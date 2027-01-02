"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { SignOutButton } from "@/components/auth/SignOutButton";
import { AppleHealthSteps } from "@/components/body/AppleHealthSteps";
import { BodyMeasurements } from "@/components/body/BodyMeasurements";
import { StepsLog } from "@/components/body/StepsLog";
import { InstallRow } from "@/components/pwa/InstallRow";
import { PaperDialog } from "@/components/ui/PaperDialog";
import { fetchMeasurements } from "@/lib/body/save-measurement";
import { fetchStepsForDate } from "@/lib/body/save-steps";
import { useTone } from "@/lib/mascot/tone";
import { lbFromKg } from "@/lib/nutrition/units";
import { useCountry } from "@/lib/profile/country";
import { COUNTRIES, CountryPicker } from "./CountryPicker";
import { DeleteAccount } from "./DeleteAccount";
import { ProfileEditor, type ProfileProps } from "./ProfileEditor";
import { ScribbyTone, TONES } from "./ScribbyTone";
import { SyncStatus } from "./SyncStatus";

type Sheet = "targets" | "weight" | "sizes" | "steps" | "country" | "tone" | "health" | "account";

const SHEET_NAMES: Record<Sheet, string> = {
  targets: "You and your targets",
  weight: "Weight",
  sizes: "Measurements",
  steps: "Steps",
  country: "Where you live",
  tone: "Scribby’s attitude",
  health: "Apple Health",
  account: "Account",
};

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const grams = (value: number | null) => (value == null ? "–" : `${Math.round(value)} g`);

/** Everything on Me, one line each. The details open when you tap. */
export function MeRows({
  profile,
  mode,
  admin,
}: {
  profile: ProfileProps;
  mode: "local" | "remote";
  admin: boolean;
}) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  /** Stays while the sheet slides away. */
  const [last, setLast] = useState<Sheet>("targets");
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [steps, setSteps] = useState<number | null>(null);
  const country = useCountry();
  const tone = useTone();

  const open = (next: Sheet) => {
    setLast(next);
    setSheet(next);
  };

  const refresh = useCallback(async () => {
    const [body, walked] = await Promise.all([fetchMeasurements(), fetchStepsForDate(todayISO())]);
    if (body.ok) {
      const latest = body.rows.filter((row) => row.kind === "weight").at(-1);
      if (latest) setWeightKg(latest.value);
    }
    if (walked.ok) setSteps(walked.row?.steps ?? null);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
    // Today links straight to the Apple Health steps.
    if (window.location.hash === "#apple-health") {
      const timer = window.setTimeout(() => open("health"), 0);
      return () => window.clearTimeout(timer);
    }
  }, [refresh]);

  const close = useCallback(() => {
    setSheet(null);
    void refresh();
  }, [refresh]);

  const weight =
    weightKg == null
      ? "Add"
      : profile.units === "imperial"
        ? `${Math.round(lbFromKg(weightKg) * 10) / 10} lb`
        : `${Math.round(weightKg * 10) / 10} kg`;

  return (
    <>
      <button
        type="button"
        onClick={() => open("targets")}
        className="surface w-full p-5 text-left"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-5xl font-bold leading-none tracking-[-0.055em] tabular-nums text-ink">
            {profile.kcalTarget?.toLocaleString("en-GB") ?? "–"}
            <span className="ml-1.5 text-[17px] font-medium tracking-[-0.01em] text-muted">kcal a day</span>
          </span>
          <span className="text-base font-semibold text-ink">Edit</span>
        </span>
        <span className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1 text-base text-muted">
          <span><b className="font-bold text-ink">{grams(profile.proteinG)}</b> protein</span>
          <span><b className="font-bold text-ink">{grams(profile.carbsG)}</b> carbs</span>
          <span><b className="font-bold text-ink">{grams(profile.fatG)}</b> fat</span>
        </span>
      </button>

      <Group>
        <Row label="Weight" value={weight} onClick={() => open("weight")} />
        <Row label="Measurements" value="Waist, chest, arm" onClick={() => open("sizes")} />
        <Row label="Steps today" value={steps == null ? "Add" : steps.toLocaleString("en-GB")} onClick={() => open("steps")} />
      </Group>

      <Group>
        <Row label="Country" value={COUNTRIES.find((row) => row.id === country)?.label} onClick={() => open("country")} />
        <Row label="Scribby’s attitude" value={TONES.find((row) => row.id === tone)?.label} onClick={() => open("tone")} />
        <Row label="Apple Health" value="Steps" onClick={() => open("health")} />
      </Group>

      <Group>
        <InstallRow />
        <Link href="/about" className={ROW}>
          About
          <Chevron />
        </Link>
        {admin ? (
          <Link href="/admin" className={ROW}>
            Admin
            <Chevron />
          </Link>
        ) : null}
        <Row label="Account" onClick={() => open("account")} />
      </Group>

      <PaperDialog
        open={sheet != null}
        title={SHEET_NAMES[last]}
        titleHidden
        cancelLabel="Close"
        onCancel={close}
      >
        {last === "targets" ? <ProfileEditor {...profile} weightKg={weightKg} onSaved={close} /> : null}
        {last === "weight" ? <BodyMeasurements key="weight" show="weight" units={profile.units} /> : null}
        {last === "sizes" ? <BodyMeasurements key="sizes" show="sizes" units={profile.units} /> : null}
        {last === "steps" ? <StepsLog weightKg={weightKg} heightCm={profile.heightCm} onSaved={refresh} /> : null}
        {last === "country" ? <CountryPicker onPicked={close} /> : null}
        {last === "tone" ? <ScribbyTone /> : null}
        {last === "health" ? <AppleHealthSteps /> : null}
        {last === "account" ? (
          <section>
            <h2 className="text-2xl font-bold tracking-[-0.035em] text-ink">Account</h2>
            <SyncStatus mode={mode} />
            <div className="mt-2 flex flex-col divide-y divide-line">
              <SignOutButton />
              {mode === "remote" ? <DeleteAccount /> : null}
            </div>
          </section>
        ) : null}
      </PaperDialog>
    </>
  );
}

const ROW =
  "press-none flex min-h-14 w-full items-center gap-2.5 text-left text-[17px] font-semibold tracking-[-0.015em] text-ink";

function Group({ children }: { children: React.ReactNode }) {
  return <div className="surface flex flex-col divide-y divide-line px-5 py-1">{children}</div>;
}

function Row({ label, value, onClick }: { label: string; value?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={ROW}>
      <span className="shrink-0">{label}</span>
      <span className="ml-auto truncate font-normal tabular-nums text-muted">{value}</span>
      <Chevron />
    </button>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="-mr-1 ml-auto shrink-0 text-[#9a9aa0] [span+&]:ml-0">
      <path d="m6 3 5 5-5 5" />
    </svg>
  );
}
