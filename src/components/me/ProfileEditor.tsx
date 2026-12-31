"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { isLocalModeActive } from "@/lib/auth/local-session-client";
import { ageFromBirthDate } from "@/lib/nutrition/bmr";
import type { Sex } from "@/lib/nutrition/bmr";
import {
  cappedPaceKgWeek,
  computeTargets,
  explainDailyTarget,
  PACE_KG_WEEK,
  type ActivityLevel,
  type Goal,
  type TargetMode,
} from "@/lib/nutrition/targets";
import { GOAL_LABELS } from "@/lib/nutrition/gaining";
import { showsTraining, type UseFor } from "@/lib/profile/use-for";
import { saveLocalProfileEdits } from "@/lib/onboarding/save-local-profile-edits";
import { saveRemoteProfileEdits } from "@/lib/onboarding/save-profile-edits";

type Props = {
  displayName: string;
  goal: string | null;
  useFor: string;
  units: string;
  kcalTarget: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  sex: string | null;
  birthDate: string | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string | null;
  paceKgWeek: number | null;
  targetMode: string | null;
};

const GOALS: Goal[] = ["lose", "maintain", "build", "recomp"];

const USES: { id: UseFor; label: string }[] = [
  { id: "food", label: "Just food" },
  { id: "both", label: "Food and gym" },
];

function asUse(value: string): UseFor {
  return value === "food" || value === "gym" ? value : "both";
}

function asGoal(value: string | null): Goal {
  if (value === "lose" || value === "maintain" || value === "build" || value === "recomp") {
    return value;
  }
  return "maintain";
}

export function ProfileEditor({
  displayName,
  goal,
  useFor,
  units,
  kcalTarget,
  proteinG,
  carbsG,
  fatG,
  sex,
  birthDate,
  heightCm,
  weightKg,
  activityLevel,
  paceKgWeek,
  targetMode,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(displayName);
  const [nextGoal, setNextGoal] = useState<Goal>(asGoal(goal));
  const [nextUse, setNextUse] = useState<UseFor>(asUse(useFor));
  const [nextUnits, setNextUnits] = useState<"metric" | "imperial">(
    units === "imperial" ? "imperial" : "metric",
  );
  const [kcal, setKcal] = useState(String(kcalTarget ?? ""));
  const [protein, setProtein] = useState(String(proteinG ?? ""));
  const [carbs, setCarbs] = useState(String(carbsG ?? ""));
  const [fat, setFat] = useState(String(fatG ?? ""));
  const [nextSex, setNextSex] = useState<Sex>(sex === "female" ? "female" : "male");
  const [nextBirth, setNextBirth] = useState(birthDate ?? "");
  const [nextHeight, setNextHeight] = useState(String(heightCm ?? ""));
  const [nextWeight, setNextWeight] = useState(String(weightKg ?? ""));
  const [nextActivity, setNextActivity] = useState<ActivityLevel>(
    activityLevel === "sedentary" ||
      activityLevel === "light" ||
      activityLevel === "moderate" ||
      activityLevel === "active" ||
      activityLevel === "very_active"
      ? activityLevel
      : "moderate",
  );
  const [nextPace, setNextPace] = useState(String(paceKgWeek || PACE_KG_WEEK.steady));
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const recalc = (forGoal: Goal) => {
    setError(null);
    if (!nextBirth || !nextHeight || !nextWeight) {
      setError("Add birthday, height and weight to recalculate.");
      return;
    }
    const age = ageFromBirthDate(
      new Date(`${nextBirth}T00:00:00`),
      new Date(),
    );
    const mode: TargetMode = targetMode === "dynamic" ? "dynamic" : "fixed";
    const pace =
      forGoal === "maintain"
        ? 0
        : cappedPaceKgWeek(Number(nextWeight), Number(nextPace) || PACE_KG_WEEK.steady);
    const computed = computeTargets({
      weightKg: Number(nextWeight),
      heightCm: Number(nextHeight),
      ageYears: age,
      sex: nextSex,
      goal: forGoal,
      activityLevel: nextActivity,
      targetMode: mode,
      paceKgWeek: pace,
    });
    setKcal(String(computed.kcalTarget));
    setProtein(String(computed.proteinG));
    setCarbs(String(computed.carbsG));
    setFat(String(computed.fatG));
    setPreview(
      explainDailyTarget({
        tdeeBaseline: computed.tdeeBaseline,
        kcalTarget: computed.kcalTarget,
        goal: forGoal,
        paceKgWeek: pace,
      }),
    );
  };

  // A new goal needs new calories, or gaining would keep a cutting target.
  const pickGoal = (id: Goal) => {
    setNextGoal(id);
    if (id !== nextGoal) recalc(id);
  };

  const save = () => {
    setError(null);
    setSaved(false);
    const payload = {
      displayName: name,
      goal: nextGoal,
      useFor: nextUse,
      units: nextUnits,
      kcalTarget: Number(kcal),
      proteinG: Number(protein),
      carbsG: Number(carbs),
      fatG: Number(fat),
      sex: nextSex,
      birthDate: nextBirth || null,
      heightCm: nextHeight ? Number(nextHeight) : null,
      weightKg: nextWeight ? Number(nextWeight) : null,
      activityLevel: nextActivity,
      paceKgWeek: nextGoal === "maintain" ? 0 : Number(nextPace) || 0,
    };
    startTransition(async () => {
      const result = isLocalModeActive()
        ? await saveLocalProfileEdits(payload)
        : await saveRemoteProfileEdits(payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  };

  return (
    <section className="surface p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-sans text-xl font-bold tracking-tight text-ink">Daily targets</h2>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-quiet min-h-11 rounded-full px-5 text-sm font-semibold"
        >
          {open ? "Close" : "Edit"}
        </button>
      </div>

      {!open ? (
        <dl className="mt-4 grid grid-cols-4 divide-x divide-line text-center">
          {(
            [
              ["kcal", kcalTarget],
              ["Protein", proteinG],
              ["Carbs", carbsG],
              ["Fat", fatG],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className="text-xl font-bold tracking-tight tabular-nums text-ink">
                {value != null ? value.toLocaleString("en-GB") : "–"}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="rise mt-4 flex flex-col gap-4">
          <label className="block" htmlFor="me-name">
            <span className="font-sans text-sm font-semibold">Display name</span>
            <input
              id="me-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field mt-1 min-h-11 w-full rounded-2xl px-3"
            />
          </label>

          <fieldset>
            <legend className="font-sans text-sm font-semibold">What you track</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {USES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={nextUse === item.id}
                  onClick={() => {
                    setNextUse(item.id);
                    if (item.id === "food" && nextGoal === "recomp") pickGoal("maintain");
                  }}
                  className={`min-h-11 rounded-2xl px-2 font-sans text-sm font-semibold ${
                    nextUse === item.id ? "bg-ink text-card" : "btn-quiet"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-sans text-sm font-semibold">Goal</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {GOALS.filter((id) => id !== "recomp" || showsTraining(nextUse)).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={nextGoal === id}
                  onClick={() => pickGoal(id)}
                  className={`min-h-11 rounded-2xl px-2 font-sans text-xs font-semibold ${
                    nextGoal === id
                      ? "bg-ink text-card"
                      : "btn-quiet"
                  }`}
                >
                  {GOAL_LABELS[id]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-sans text-sm font-semibold">Weight unit</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={nextUnits === "metric"}
                onClick={() => setNextUnits("metric")}
                className={`min-h-11 rounded-2xl px-2 font-sans text-sm font-semibold ${
                  nextUnits === "metric"
                    ? "bg-ink text-card"
                    : "btn-quiet"
                }`}
              >
                kg
              </button>
              <button
                type="button"
                aria-pressed={nextUnits === "imperial"}
                onClick={() => setNextUnits("imperial")}
                className={`min-h-11 rounded-2xl px-2 font-sans text-sm font-semibold ${
                  nextUnits === "imperial"
                    ? "bg-ink text-card"
                    : "btn-quiet"
                }`}
              >
                lb
              </button>
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-2">
            <label className="block" htmlFor="me-sex">
              <span className="font-sans text-xs font-semibold text-muted">Sex</span>
              <select
                id="me-sex"
                value={nextSex}
                onChange={(e) =>
                  setNextSex(e.target.value === "female" ? "female" : "male")
                }
                className="field mt-1 min-h-11 w-full rounded-2xl px-3"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <label className="block" htmlFor="me-birth">
              <span className="font-sans text-xs font-semibold text-muted">Birthday</span>
              <input
                id="me-birth"
                type="date"
                value={nextBirth}
                onChange={(e) => setNextBirth(e.target.value)}
                className="field mt-1 min-h-11 w-full rounded-2xl px-3"
              />
            </label>
            <NumberField id="me-height" label="Height cm" value={nextHeight} onChange={setNextHeight} />
            <NumberField id="me-weight" label="Weight kg" value={nextWeight} onChange={setNextWeight} />
          </div>

          <label className="block" htmlFor="me-activity">
            <span className="font-sans text-xs font-semibold text-muted">Activity</span>
            <select
              id="me-activity"
              value={nextActivity}
              onChange={(e) => setNextActivity(e.target.value as ActivityLevel)}
              className="field mt-1 min-h-11 w-full rounded-2xl px-3"
            >
              <option value="sedentary">Mostly sitting</option>
              <option value="light">Light</option>
              <option value="moderate">Moderate</option>
              <option value="active">Active</option>
              <option value="very_active">Very active</option>
            </select>
          </label>

          {nextGoal !== "maintain" ? (
            <NumberField
              id="me-pace"
              label="Pace kg/week"
              value={nextPace}
              onChange={setNextPace}
            />
          ) : null}

          <button
            type="button"
            onClick={() => recalc(nextGoal)}
            className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
          >
            Recalculate targets
          </button>
          {preview ? (
            <p className="rounded-2xl bg-fill px-3 py-2 font-sans text-sm text-ink">
              {preview}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <NumberField id="me-kcal" label="Calories" value={kcal} onChange={setKcal} />
            <NumberField id="me-protein" label="Protein g" value={protein} onChange={setProtein} />
            <NumberField id="me-carbs" label="Carbs g" value={carbs} onChange={setCarbs} />
            <NumberField id="me-fat" label="Fat g" value={fat} onChange={setFat} />
          </div>

          {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
          {saved ? (
            <p className="font-sans text-sm text-ink">Saved.</p>
          ) : null}

          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
          >
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      )}
    </section>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block" htmlFor={id}>
      <span className="font-sans text-xs font-semibold text-muted">{label}</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field mt-1 min-h-11 w-full rounded-2xl px-3 tabular-nums"
      />
    </label>
  );
}
