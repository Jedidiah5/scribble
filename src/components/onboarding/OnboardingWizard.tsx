"use client";

import { use, useMemo, useState, useTransition } from "react";
import { io } from "next/cache";
import { useRouter } from "next/navigation";

import { ageFromBirthDate } from "@/lib/nutrition/bmr";
import {
  computeTargets,
  explainDailyTarget,
  PACE_KG_WEEK,
  cappedPaceKgWeek,
  isBelowSafetyFloor,
  type PaceLabel,
} from "@/lib/nutrition/targets";
import { cmFromIn, kgFromLb, lbFromKg } from "@/lib/nutrition/units";
import { GOAL_LABELS } from "@/lib/nutrition/gaining";
import { INITIAL_DRAFT, type DraftState } from "@/lib/onboarding/defaults";
import { isLocalModeActive } from "@/lib/auth/local-session-client";
import { signOutHere } from "@/lib/auth/sign-out";
import { saveLocalOnboardingProfile } from "@/lib/onboarding/save-local-profile";
import { saveOnboardingProfile } from "@/lib/onboarding/save-profile";
import type { OnboardingStep } from "@/lib/onboarding/schema";
import { ChoiceButton } from "./ChoiceButton";
import { StepChrome } from "./StepChrome";

function NumberField({
  id,
  label,
  value,
  onChange,
  suffix,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
  min?: number;
  max?: number;
  suffix?: string;
}) {
  return (
    <label className="mt-3 block" htmlFor={id}>
      <span className="font-sans text-sm font-semibold text-ink">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <input
          id={id}
          data-scribby=""
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="field min-h-11 w-full rounded-2xl px-3 tabular-nums"
        />
        {suffix ? (
          <span className="shrink-0 font-sans text-sm text-muted">{suffix}</span>
        ) : null}
      </div>
    </label>
  );
}

export function OnboardingWizard() {
  use(io());

  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>(1);
  const [draft, setDraft] = useState<DraftState>(INITIAL_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [heightIn, setHeightIn] = useState("");
  const [weightLb, setWeightLb] = useState("");
  const [heightCmStr, setHeightCmStr] = useState(String(INITIAL_DRAFT.heightCm));
  const [weightKgStr, setWeightKgStr] = useState(String(INITIAL_DRAFT.weightKg));

  const patch = (partial: DraftState) =>
    setDraft((d) => ({ ...d, ...partial }));

  const computed = useMemo(() => {
    if (
      !draft.sex ||
      !draft.birthDate ||
      !draft.heightCm ||
      !draft.weightKg ||
      !draft.goal ||
      !draft.activityLevel ||
      !draft.targetMode
    ) {
      return null;
    }
    const age = ageFromBirthDate(
      new Date(`${draft.birthDate}T00:00:00`),
      new Date(),
    );
    if (age < 13 || age > 100) return null;

    const paceLabel = (draft.paceLabel ?? "steady") as PaceLabel;
    const paceKgWeek =
      draft.goal === "maintain"
        ? 0
        : cappedPaceKgWeek(draft.weightKg, PACE_KG_WEEK[paceLabel]);

    return computeTargets({
      weightKg: draft.weightKg,
      heightCm: draft.heightCm,
      ageYears: age,
      sex: draft.sex,
      goal: draft.goal,
      activityLevel: draft.activityLevel,
      targetMode: draft.targetMode,
      paceKgWeek,
    });
  }, [draft]);

  const go = (n: OnboardingStep) => {
    setError(null);
    setStep(n);
  };

  const [leaving, setLeaving] = useState(false);
  /** Back to the sign-in page. It only opens for people who are signed out. */
  const leave = async () => {
    setLeaving(true);
    await signOutHere();
    // A full load, so nothing remembers the account they left.
    window.location.replace("/login");
  };

  const finish = () => {
    if (!computed) {
      setError("Fill in the earlier steps so we can calculate targets.");
      return;
    }
    const payload = {
      displayName: draft.displayName,
      units: draft.units ?? "metric",
      sex: draft.sex,
      birthDate: draft.birthDate,
      heightCm: draft.heightCm,
      weightKg: draft.weightKg,
      goal: draft.goal,
      useFor: draft.useFor ?? "both",
      goalWeightKg: draft.goal === "maintain" ? null : draft.goalWeightKg ?? null,
      paceLabel: draft.goal === "maintain" ? null : draft.paceLabel ?? "steady",
      activityLevel: draft.activityLevel ?? "moderate",
      trainingDays: draft.trainingDays ?? 3,
      trainingType: draft.trainingType ?? "strength",
      experience: draft.experience ?? "beginner",
      targetMode: draft.targetMode ?? "fixed",
      bodyFatPct: draft.bodyFatPct ?? null,
      dietaryNotes: draft.dietaryNotes ?? "",
      kcalTarget: draft.kcalTarget ?? computed.kcalTarget,
      proteinG: draft.proteinG ?? computed.proteinG,
      carbsG: draft.carbsG ?? computed.carbsG,
      fatG: draft.fatG ?? computed.fatG,
    };

    startTransition(async () => {
      const result = isLocalModeActive()
        ? await saveLocalOnboardingProfile(payload)
        : await saveOnboardingProfile(payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace("/today");
      router.refresh();
    });
  };

  if (step === 1) {
    return (
      <StepChrome
        step={1}
        title="Name and goal"
        subtitle="A short setup so Scribble can greet you and set a daily target."
        onBack={() => void leave()}
        backLabel={leaving ? "Going back…" : "Back"}
        backDisabled={leaving}
        onNext={() => {
          if (!draft.displayName?.trim()) {
            setError("Add a name to continue.");
            return;
          }
          if (!draft.useFor) {
            setError("Pick what you want to track.");
            return;
          }
          if (!draft.goal) {
            setError("Pick a goal to continue.");
            return;
          }
          if (draft.goal !== "maintain" && !draft.paceLabel) {
            setError("Pick a weekly pace to continue.");
            return;
          }
          go(2);
        }}
      >
        <label className="block" htmlFor="displayName">
          <span className="font-sans text-sm font-semibold">Name</span>
          <input
            id="displayName"
            data-scribby=""
            value={draft.displayName ?? ""}
            onChange={(e) => patch({ displayName: e.target.value })}
            className="mt-1 field min-h-11 w-full rounded-2xl px-3"
            autoComplete="nickname"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <ChoiceButton
            selected={draft.units === "metric"}
            onClick={() => patch({ units: "metric" })}
            title="kg"
            description="Metric"
          />
          <ChoiceButton
            selected={draft.units === "imperial"}
            onClick={() => patch({ units: "imperial" })}
            title="lb"
            description="Imperial"
          />
        </div>
        <p className="mt-2 font-sans text-sm font-semibold">What do you want to track?</p>
        {(
          [
            ["food", "Just food", "Calories, meals and weight. No gym screens"],
            ["both", "Food and gym", "Everything, plus workouts and exercises"],
          ] as const
        ).map(([value, title, description], i) => (
          <ChoiceButton
            key={value}
            first={i === 0}
            selected={draft.useFor === value}
            title={title}
            description={description}
            onClick={() =>
              patch({
                useFor: value,
                trainingDays: value === "food" ? 0 : INITIAL_DRAFT.trainingDays,
                trainingType: value === "food" ? "none" : INITIAL_DRAFT.trainingType,
                // Recomp only makes sense with lifting.
                ...(value === "food" && draft.goal === "recomp" ? { goal: undefined } : {}),
              })
            }
          />
        ))}
        <p className="mt-2 font-sans text-sm font-semibold">What is your goal?</p>
        {(
          [
            ["lose", GOAL_LABELS.lose, "Eat a bit less than you burn"],
            ["maintain", GOAL_LABELS.maintain, "Hold your weight and build good habits"],
            [
              "build",
              GOAL_LABELS.build,
              draft.useFor === "food"
                ? "Eat a bit more than you burn"
                : "Eat a bit more than you burn, to add size or muscle",
            ],
            ["recomp", GOAL_LABELS.recomp, "Lose fat slowly while you keep lifting"],
          ] as const
        ).filter(([value]) => value !== "recomp" || draft.useFor !== "food").map(([value, title, description], i) => (
          <ChoiceButton
            key={value}
            first={i === 0}
            selected={draft.goal === value}
            title={title}
            description={description}
            onClick={() =>
              patch({
                goal: value,
                paceLabel: value === "maintain" ? null : draft.paceLabel ?? "steady",
              })
            }
          />
        ))}
        {draft.goal && draft.goal !== "maintain" ? (
          <div className="mt-2 flex flex-col gap-3">
            <p className="font-sans text-sm font-semibold">Weekly pace</p>
            {(
              [
                ["gentle", "Gentle", "About 0.25 kg a week"],
                ["steady", "Steady", "About 0.5 kg a week"],
                ["fast", "Fast", "About 0.75 kg a week"],
              ] as const
            ).map(([value, title, description], i) => (
              <ChoiceButton
                key={value}
                first={i === 0}
                selected={draft.paceLabel === value}
                title={title}
                description={description}
                onClick={() => patch({ paceLabel: value })}
              />
            ))}
          </div>
        ) : null}
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </StepChrome>
    );
  }

  if (step === 2) {
    const imperial = draft.units === "imperial";
    return (
      <StepChrome
        step={2}
        title="Body and activity"
        subtitle="Defaults are filled in. Change anything that is not you."
        onBack={() => go(1)}
        onNext={() => {
          if (!draft.sex || !draft.birthDate || !draft.heightCm || !draft.weightKg) {
            setError("Complete sex, birthday, height and weight.");
            return;
          }
          if (computed) {
            patch({
              kcalTarget: computed.kcalTarget,
              proteinG: computed.proteinG,
              carbsG: computed.carbsG,
              fatG: computed.fatG,
            });
          }
          go(3);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <ChoiceButton
            selected={draft.sex === "male"}
            onClick={() => patch({ sex: "male" })}
            title="Male"
          />
          <ChoiceButton
            selected={draft.sex === "female"}
            onClick={() => patch({ sex: "female" })}
            title="Female"
          />
        </div>
        <label className="mt-3 block" htmlFor="birthDate">
          <span className="font-sans text-sm font-semibold">Date of birth</span>
          <input
            id="birthDate"
            data-scribby=""
            type="date"
            value={draft.birthDate ?? ""}
            onChange={(e) => patch({ birthDate: e.target.value })}
            className="mt-1 field min-h-11 w-full rounded-2xl px-3"
          />
        </label>
        {imperial ? (
          <>
            <NumberField
              id="heightIn"
              label="Height"
              suffix="in"
              value={heightIn || String(Math.round((draft.heightCm ?? 170) / 2.54))}
              onChange={(v) => {
                setHeightIn(v);
                const n = Number(v);
                if (Number.isFinite(n) && n > 0) patch({ heightCm: cmFromIn(n) });
              }}
            />
            <NumberField
              id="weightLb"
              label="Current weight"
              suffix="lb"
              value={
                weightLb ||
                String(Math.round(lbFromKg(draft.weightKg ?? 70) * 10) / 10)
              }
              onChange={(v) => {
                setWeightLb(v);
                const n = Number(v);
                if (Number.isFinite(n) && n > 0) patch({ weightKg: kgFromLb(n) });
              }}
            />
          </>
        ) : (
          <>
            <NumberField
              id="heightCm"
              label="Height"
              suffix="cm"
              value={heightCmStr}
              onChange={(v) => {
                setHeightCmStr(v);
                const n = Number(v);
                if (Number.isFinite(n) && n > 0) patch({ heightCm: n });
              }}
            />
            <NumberField
              id="weightKg"
              label="Current weight"
              suffix="kg"
              step="0.1"
              value={weightKgStr}
              onChange={(v) => {
                setWeightKgStr(v);
                const n = Number(v);
                if (Number.isFinite(n) && n > 0) patch({ weightKg: n });
              }}
            />
          </>
        )}
        <p className="mt-2 font-sans text-sm font-semibold">Daily activity</p>
        {(
          [
            ["sedentary", "Mostly sitting"],
            ["light", "Light"],
            ["moderate", "Moderate"],
            ["active", "Active"],
            ["very_active", "Very active"],
          ] as const
        ).map(([value, title], i) => (
          <ChoiceButton
            key={value}
            first={i === 0}
            selected={draft.activityLevel === value}
            title={title}
            onClick={() => patch({ activityLevel: value })}
          />
        ))}
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </StepChrome>
    );
  }

  const kcal = draft.kcalTarget ?? computed?.kcalTarget ?? 0;
  const protein = draft.proteinG ?? computed?.proteinG ?? 0;
  const carbs = draft.carbsG ?? computed?.carbsG ?? 0;
  const fat = draft.fatG ?? computed?.fatG ?? 0;
  const floorWarn = draft.sex != null && isBelowSafetyFloor(kcal, draft.sex);

  return (
    <StepChrome
      step={3}
      title="Daily targets"
      subtitle="Edit anything before you start. You can change these later on Me."
      onBack={() => go(2)}
      onNext={finish}
      nextLabel={pending ? "Saving…" : "Start scribbling"}
      nextDisabled={pending || !computed}
    >
      {!computed ? (
        <p className="font-sans text-sm text-tomato">
          Missing details from earlier steps.
        </p>
      ) : (
        <>
          <p className="rounded-2xl bg-fill px-3 py-2 font-sans text-sm text-ink">
            {explainDailyTarget({
              tdeeBaseline: computed.tdeeBaseline,
              kcalTarget: computed.kcalTarget,
              goal: draft.goal ?? "maintain",
              paceKgWeek:
                draft.goal === "maintain"
                  ? 0
                  : cappedPaceKgWeek(
                      draft.weightKg ?? 70,
                      PACE_KG_WEEK[(draft.paceLabel ?? "steady") as PaceLabel],
                    ),
            })}
          </p>
          <TargetField
            label="Calories"
            why={computed.why.kcal}
            value={kcal}
            onChange={(n) => patch({ kcalTarget: n })}
            suffix="kcal"
          />
          <TargetField
            label="Protein"
            why={computed.why.protein}
            value={protein}
            onChange={(n) => patch({ proteinG: n })}
            suffix="g"
          />
          <TargetField
            label="Carbs"
            why={computed.why.carbs}
            value={carbs}
            onChange={(n) => patch({ carbsG: n })}
            suffix="g"
          />
          <TargetField
            label="Fat"
            why={computed.why.fat}
            value={fat}
            onChange={(n) => patch({ fatG: n })}
            suffix="g"
          />
          {(computed.belowFloor || floorWarn) && (
            <p className="rounded-2xl border border-ink bg-fill px-3 py-2 font-sans text-sm text-ink">
              Safety floor: we don&apos;t suggest below {computed.floorKcal} kcal.
              Manual values under the floor are allowed but flagged.
            </p>
          )}
        </>
      )}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
    </StepChrome>
  );
}

function TargetField({
  label,
  why,
  value,
  onChange,
  suffix,
}: {
  label: string;
  why: string;
  value: number;
  onChange: (n: number) => void;
  suffix: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (Number.isFinite(value) ? String(value) : "");

  return (
    <label className="surface-inset block rounded-2xl p-3">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-sans text-xl font-semibold tracking-tight">{label}</span>
        <span className="font-sans text-xs text-muted">{suffix}</span>
      </span>
      <input
        data-scribby="62"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={shown}
        onFocus={() => setDraft(Number.isFinite(value) ? String(value) : "")}
        onChange={(e) => {
          const next = e.target.value.replace(/\D/g, "");
          setDraft(next);
          if (next !== "") onChange(Number(next));
        }}
        onBlur={() => setDraft(null)}
        className="field mt-2 min-h-11 w-full rounded-2xl px-3 font-sans text-2xl font-semibold tracking-tight"
      />
      <span className="mt-2 block font-sans text-sm text-muted">{why}</span>
    </label>
  );
}
