"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { isLocalModeActive } from "@/lib/auth/local-session-client";
import { ageFromBirthDate } from "@/lib/nutrition/bmr";
import type { Sex } from "@/lib/nutrition/bmr";
import {
  computeTargets,
  explainDailyTarget,
  type ActivityLevel,
  type TargetMode,
} from "@/lib/nutrition/targets";
import { saveLocalProfileEdits } from "@/lib/onboarding/save-local-profile-edits";
import { saveRemoteProfileEdits } from "@/lib/onboarding/save-profile-edits";

type Goal = "lose" | "maintain" | "build" | "recomp";

type Props = {
  displayName: string;
  goal: string | null;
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

const GOALS: { id: Goal; label: string }[] = [
  { id: "lose", label: "Lose fat" },
  { id: "maintain", label: "Maintain" },
  { id: "build", label: "Build muscle" },
  { id: "recomp", label: "Recomp" },
];

function asGoal(value: string | null): Goal {
  if (value === "lose" || value === "maintain" || value === "build" || value === "recomp") {
    return value;
  }
  return "maintain";
}

export function ProfileEditor({
  displayName,
  goal,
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
  const [nextPace, setNextPace] = useState(String(paceKgWeek ?? 0.5));
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const recalc = () => {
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
    const pace = nextGoal === "maintain" ? 0 : Number(nextPace) || 0.5;
    const computed = computeTargets({
      weightKg: Number(nextWeight),
      heightCm: Number(nextHeight),
      ageYears: age,
      sex: nextSex,
      goal: nextGoal,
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
        goal: nextGoal,
        paceKgWeek: pace,
      }),
    );
  };

  const save = () => {
    setError(null);
    setSaved(false);
    const payload = {
      displayName: name,
      goal: nextGoal,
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
    <section className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">Profile & targets</h2>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          {open ? "Close" : "Edit Profile & Daily Targets"}
        </button>
      </div>

      {!open ? (
        <p className="mt-2 font-sans text-sm text-muted">
          {kcalTarget ?? "—"} kcal · P {proteinG ?? "—"} · C {carbsG ?? "—"} · F{" "}
          {fatG ?? "—"} · {units === "imperial" ? "lb" : "kg"}
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <label className="block" htmlFor="me-name">
            <span className="font-sans text-sm font-semibold">Display name</span>
            <input
              id="me-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-fill px-3"
            />
          </label>

          <fieldset>
            <legend className="font-sans text-sm font-semibold">Goal</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {GOALS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={nextGoal === item.id}
                  onClick={() => setNextGoal(item.id)}
                  className={`min-h-11 rounded-2xl border px-2 font-sans text-xs font-semibold ${
                    nextGoal === item.id
                      ? "border-ink bg-fill"
                      : "border-ink bg-card"
                  }`}
                >
                  {item.label}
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
                className={`min-h-11 rounded-2xl border px-2 font-sans text-sm font-semibold ${
                  nextUnits === "metric"
                    ? "border-ink bg-fill"
                    : "border-ink bg-card"
                }`}
              >
                kg
              </button>
              <button
                type="button"
                aria-pressed={nextUnits === "imperial"}
                onClick={() => setNextUnits("imperial")}
                className={`min-h-11 rounded-2xl border px-2 font-sans text-sm font-semibold ${
                  nextUnits === "imperial"
                    ? "border-ink bg-fill"
                    : "border-ink bg-card"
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
                className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-fill px-3"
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
                className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-fill px-3"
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
              className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-fill px-3"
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
            onClick={recalc}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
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
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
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
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-fill px-3"
      />
    </label>
  );
}
