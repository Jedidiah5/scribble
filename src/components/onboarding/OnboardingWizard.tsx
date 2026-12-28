"use client";

import { use, useMemo, useState, useTransition } from "react";
import { io } from "next/cache";
import { useRouter } from "next/navigation";

import { ageFromBirthDate } from "@/lib/nutrition/bmr";
import {
  computeTargets,
  PACE_KG_WEEK,
  cappedPaceKgWeek,
  isBelowSafetyFloor,
  type PaceLabel,
} from "@/lib/nutrition/targets";
import { cmFromIn, inFromCm, kgFromLb, lbFromKg } from "@/lib/nutrition/units";
import { INITIAL_DRAFT, type DraftState } from "@/lib/onboarding/defaults";
import { isLocalModeActive } from "@/lib/auth/local-session-client";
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
  step = "1",
  min,
  max,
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
    <label className="block" htmlFor={id}>
      <span className="font-sans text-sm font-semibold text-ink">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3"
        />
        {suffix ? (
          <span className="shrink-0 font-sans text-sm text-muted">{suffix}</span>
        ) : null}
      </div>
    </label>
  );
}

export function OnboardingWizard() {
  // Client SSR still prerenders — defer wall-clock reads to request time.
  use(io());

  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>(1);
  const [draft, setDraft] = useState<DraftState>(INITIAL_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Imperial display buffers
  const [heightIn, setHeightIn] = useState("");
  const [weightLb, setWeightLb] = useState("");
  const [goalWeightLb, setGoalWeightLb] = useState("");
  const [heightCmStr, setHeightCmStr] = useState("");
  const [weightKgStr, setWeightKgStr] = useState("");
  const [goalWeightKgStr, setGoalWeightKgStr] = useState("");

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

  const syncTargetsIntoDraft = () => {
    if (!computed) return;
    patch({
      kcalTarget: draft.kcalTarget ?? computed.kcalTarget,
      proteinG: draft.proteinG ?? computed.proteinG,
      carbsG: draft.carbsG ?? computed.carbsG,
      fatG: draft.fatG ?? computed.fatG,
    });
  };

  const finish = () => {
    if (!computed) {
      setError("Fill in the earlier steps so we can calculate targets.");
      return;
    }
    const payload = {
      displayName: draft.displayName,
      units: draft.units,
      sex: draft.sex,
      birthDate: draft.birthDate,
      heightCm: draft.heightCm,
      weightKg: draft.weightKg,
      goal: draft.goal,
      useFor: draft.useFor,
      goalWeightKg: draft.goal === "maintain" ? null : draft.goalWeightKg ?? null,
      paceLabel: draft.goal === "maintain" ? null : draft.paceLabel ?? "steady",
      activityLevel: draft.activityLevel,
      trainingDays: draft.trainingDays ?? 0,
      trainingType: draft.trainingType,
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
        title="What should we call you?"
        subtitle="And which units feel right."
        onNext={() => {
          if (!draft.displayName?.trim()) {
            setError("Add a name to continue.");
            return;
          }
          go(2);
        }}
        nextDisabled={!draft.displayName?.trim()}
      >
        <label className="block" htmlFor="displayName">
          <span className="font-sans text-sm font-semibold">Name</span>
          <input
            id="displayName"
            value={draft.displayName ?? ""}
            onChange={(e) => patch({ displayName: e.target.value })}
            className="mt-1 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3"
            autoComplete="nickname"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <ChoiceButton
            selected={draft.units === "metric"}
            onClick={() => patch({ units: "metric" })}
            title="Metric"
            description="kg, cm"
          />
          <ChoiceButton
            selected={draft.units === "imperial"}
            onClick={() => patch({ units: "imperial" })}
            title="Imperial"
            description="lb, in"
          />
        </div>
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </StepChrome>
    );
  }

  if (step === 2) {
    const imperial = draft.units === "imperial";
    return (
      <StepChrome
        step={2}
        title="About you"
        subtitle="Sex, birthday, height and weight for the maths."
        onBack={() => go(1)}
        onNext={() => {
          if (!draft.sex || !draft.birthDate || !draft.heightCm || !draft.weightKg) {
            setError("Complete each field.");
            return;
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
        <label className="block" htmlFor="birthDate">
          <span className="font-sans text-sm font-semibold">Date of birth</span>
          <input
            id="birthDate"
            type="date"
            value={draft.birthDate ?? ""}
            onChange={(e) => patch({ birthDate: e.target.value })}
            className="mt-1 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3"
          />
        </label>
        {imperial ? (
          <>
            <NumberField
              id="heightIn"
              label="Height"
              suffix="in"
              value={heightIn}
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
              value={weightLb}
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
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </StepChrome>
    );
  }

  if (step === 3) {
    return (
      <StepChrome
        step={3}
        title="What's the goal?"
        onBack={() => go(2)}
        hideNext
      >
        {(
          [
            ["lose", "Lose fat", "Steady deficit, protein kept high"],
            ["maintain", "Maintain", "Hold weight, dial in habits"],
            ["build", "Build muscle", "Surplus with room to train"],
            ["recomp", "Recomp", "Mild cut, keep lifting hard"],
          ] as const
        ).map(([value, title, description]) => (
          <ChoiceButton
            key={value}
            selected={draft.goal === value}
            title={title}
            description={description}
            onClick={() => {
              patch({
                goal: value,
                paceLabel: value === "maintain" ? null : draft.paceLabel ?? "steady",
                goalWeightKg: value === "maintain" ? null : draft.goalWeightKg,
              });
              go(4);
            }}
          />
        ))}
      </StepChrome>
    );
  }

  if (step === 4) {
    return (
      <StepChrome
        step={4}
        title="What's Scribble for?"
        subtitle="This only reorders your home screen. Nothing is locked."
        onBack={() => go(3)}
        hideNext
      >
        {(
          [
            ["food", "Food", "Macros and meals up front"],
            ["gym", "Gym", "Training first"],
            ["both", "Both", "Food and training together"],
          ] as const
        ).map(([value, title, description]) => (
          <ChoiceButton
            key={value}
            selected={draft.useFor === value}
            title={title}
            description={description}
            onClick={() => {
              patch({ useFor: value });
              go(draft.goal === "maintain" ? 6 : 5);
            }}
          />
        ))}
      </StepChrome>
    );
  }

  if (step === 5) {
    const imperial = draft.units === "imperial";
    return (
      <StepChrome
        step={5}
        title="Goal weight & pace"
        subtitle="Pace is capped at about 1% of bodyweight per week."
        onBack={() => go(4)}
        onNext={() => {
          if (!draft.goalWeightKg || !draft.paceLabel) {
            setError("Pick a goal weight and pace.");
            return;
          }
          go(6);
        }}
      >
        {imperial ? (
          <NumberField
            id="goalWeightLb"
            label="Goal weight"
            suffix="lb"
            value={goalWeightLb}
            onChange={(v) => {
              setGoalWeightLb(v);
              const n = Number(v);
              if (Number.isFinite(n) && n > 0) patch({ goalWeightKg: kgFromLb(n) });
            }}
          />
        ) : (
          <NumberField
            id="goalWeightKg"
            label="Goal weight"
            suffix="kg"
            step="0.1"
            value={goalWeightKgStr}
            onChange={(v) => {
              setGoalWeightKgStr(v);
              const n = Number(v);
              if (Number.isFinite(n) && n > 0) patch({ goalWeightKg: n });
            }}
          />
        )}
        <div className="grid gap-3">
          {(
            [
              ["gentle", "Gentle", `${PACE_KG_WEEK.gentle} kg / week`],
              ["steady", "Steady", `${PACE_KG_WEEK.steady} kg / week`],
              ["fast", "Fast", `${PACE_KG_WEEK.fast} kg / week`],
            ] as const
          ).map(([value, title, description]) => (
            <ChoiceButton
              key={value}
              selected={draft.paceLabel === value}
              title={title}
              description={description}
              onClick={() => patch({ paceLabel: value })}
            />
          ))}
        </div>
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </StepChrome>
    );
  }

  if (step === 6) {
    return (
      <StepChrome
        step={6}
        title="Daily activity"
        subtitle="Outside the gym — desk day, walking, on your feet."
        onBack={() => go(draft.goal === "maintain" ? 4 : 5)}
        hideNext
      >
        {(
          [
            ["sedentary", "Mostly sitting", "Desk job, little walking"],
            ["light", "Light", "Some walking most days"],
            ["moderate", "Moderate", "On your feet a fair bit"],
            ["active", "Active", "Physical job or lots of walking"],
            ["very_active", "Very active", "Hard physical work"],
          ] as const
        ).map(([value, title, description]) => (
          <ChoiceButton
            key={value}
            selected={draft.activityLevel === value}
            title={title}
            description={description}
            onClick={() => {
              patch({ activityLevel: value });
              go(7);
            }}
          />
        ))}
      </StepChrome>
    );
  }

  if (step === 7) {
    return (
      <StepChrome
        step={7}
        title="Training"
        subtitle="Days per week, main type, experience."
        onBack={() => go(6)}
        onNext={() => {
          if (draft.trainingDays == null || !draft.experience) {
            setError("Pick training days and experience.");
            return;
          }
          go(8);
        }}
      >
        <label className="block" htmlFor="trainingDays">
          <span className="font-sans text-sm font-semibold">Days per week</span>
          <input
            id="trainingDays"
            type="range"
            min={0}
            max={7}
            value={draft.trainingDays ?? 3}
            onChange={(e) => patch({ trainingDays: Number(e.target.value) })}
            className="mt-3 w-full"
          />
          <p className="mt-1 font-display text-2xl">{draft.trainingDays ?? 3}</p>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["strength", "Strength"],
              ["cardio", "Cardio"],
              ["mixed", "Mixed"],
              ["none", "None yet"],
            ] as const
          ).map(([value, title]) => (
            <ChoiceButton
              key={value}
              selected={draft.trainingType === value}
              title={title}
              onClick={() => patch({ trainingType: value })}
            />
          ))}
        </div>
        <div className="grid gap-3">
          {(
            [
              ["beginner", "Beginner"],
              ["intermediate", "Intermediate"],
              ["advanced", "Advanced"],
            ] as const
          ).map(([value, title]) => (
            <ChoiceButton
              key={value}
              selected={draft.experience === value}
              title={title}
              onClick={() => patch({ experience: value })}
            />
          ))}
        </div>
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </StepChrome>
    );
  }

  if (step === 8) {
    return (
      <StepChrome
        step={8}
        title="How should calories work?"
        subtitle="Fixed keeps training inside the target. Dynamic starts lower and earns calories back."
        onBack={() => go(7)}
        hideNext
      >
        <ChoiceButton
          selected={draft.targetMode === "fixed"}
          title="Fixed (recommended)"
          description="Training is already baked into your daily target."
          onClick={() => {
            patch({ targetMode: "fixed" });
            go(9);
          }}
        />
        <ChoiceButton
          selected={draft.targetMode === "dynamic"}
          title="Dynamic"
          description="Baseline BMR × 1.2; workouts and steps add calories at 50% eat-back."
          onClick={() => {
            patch({ targetMode: "dynamic" });
            go(9);
          }}
        />
      </StepChrome>
    );
  }

  if (step === 9) {
    return (
      <StepChrome
        step={9}
        title="Anything else?"
        subtitle="Optional — skip if you like."
        onBack={() => go(8)}
        onNext={() => {
          syncTargetsIntoDraft();
          if (computed) {
            patch({
              kcalTarget: computed.kcalTarget,
              proteinG: computed.proteinG,
              carbsG: computed.carbsG,
              fatG: computed.fatG,
            });
          }
          go(10);
        }}
        nextLabel="See my targets"
      >
        <NumberField
          id="bodyFat"
          label="Body fat % (optional)"
          suffix="%"
          step="0.1"
          value={draft.bodyFatPct != null ? String(draft.bodyFatPct) : ""}
          onChange={(v) => {
            if (!v) {
              patch({ bodyFatPct: null });
              return;
            }
            const n = Number(v);
            if (Number.isFinite(n)) patch({ bodyFatPct: n });
          }}
        />
        <label className="block" htmlFor="dietary">
          <span className="font-sans text-sm font-semibold">
            Dietary notes (optional)
          </span>
          <textarea
            id="dietary"
            rows={3}
            value={draft.dietaryNotes ?? ""}
            onChange={(e) => patch({ dietaryNotes: e.target.value })}
            placeholder="e.g. no pork, lactose free"
            className="mt-1 w-full rounded-sm border-[1.5px] border-ink bg-card px-3 py-2"
          />
          <span className="mt-1 block font-sans text-xs text-muted">
            Saved only on this device for now — no profile column yet.
          </span>
        </label>
      </StepChrome>
    );
  }

  // Step 10 — results
  const kcal = draft.kcalTarget ?? computed?.kcalTarget ?? 0;
  const protein = draft.proteinG ?? computed?.proteinG ?? 0;
  const carbs = draft.carbsG ?? computed?.carbsG ?? 0;
  const fat = draft.fatG ?? computed?.fatG ?? 0;
  const floorWarn =
    draft.sex != null && isBelowSafetyFloor(kcal, draft.sex);

  return (
    <StepChrome
      step={10}
      title="Your targets"
      subtitle="Edit anything. Each number has a one-line why."
      onBack={() => go(9)}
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
          <p className="font-sans text-xs text-muted">
            BMR ~{computed.bmr} kcal · TDEE baseline ~{computed.tdeeBaseline}{" "}
            kcal. {computed.why.tdee}.
          </p>
          {(computed.belowFloor || floorWarn) && (
            <p className="rounded-sm border-[1.5px] border-tomato bg-note/40 px-3 py-2 font-sans text-sm text-ink">
              Safety floor: we don&apos;t suggest below{" "}
              {computed.floorKcal} kcal. Manual values under the floor are
              allowed but flagged.
            </p>
          )}
          {draft.units === "imperial" && draft.weightKg ? (
            <p className="font-sans text-xs text-muted">
              Stored as metric internally (
              {lbFromKg(draft.weightKg).toFixed(1)} lb ·{" "}
              {draft.heightCm ? inFromCm(draft.heightCm).toFixed(1) : "—"} in).
            </p>
          ) : null}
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
  return (
    <label className="block rounded-sm border-[1.5px] border-ink bg-card p-3">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-display text-xl">{label}</span>
        <span className="font-sans text-xs text-muted">{suffix}</span>
      </span>
      <input
        type="number"
        inputMode="numeric"
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-paper px-3 font-display text-2xl"
      />
      <span className="mt-2 block font-hand text-lg text-pen">{why}</span>
    </label>
  );
}
