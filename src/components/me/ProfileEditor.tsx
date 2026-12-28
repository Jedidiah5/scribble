"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { isLocalModeActive } from "@/lib/auth/local-session-client";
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
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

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
    <section className="rounded-sm border-[1.5px] border-ink bg-card p-4 shadow-[2px_2px_0_0_var(--ink)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl text-ink">Profile & targets</h2>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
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
              className="mt-1 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-paper px-3"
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
                  className={`min-h-11 rounded-sm border-[1.5px] px-2 font-sans text-xs font-semibold ${
                    nextGoal === item.id
                      ? "border-tomato bg-card shadow-[2px_2px_0_0_var(--tomato)]"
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
                className={`min-h-11 rounded-sm border-[1.5px] px-2 font-sans text-sm font-semibold ${
                  nextUnits === "metric"
                    ? "border-tomato bg-card shadow-[2px_2px_0_0_var(--tomato)]"
                    : "border-ink bg-card"
                }`}
              >
                kg
              </button>
              <button
                type="button"
                aria-pressed={nextUnits === "imperial"}
                onClick={() => setNextUnits("imperial")}
                className={`min-h-11 rounded-sm border-[1.5px] px-2 font-sans text-sm font-semibold ${
                  nextUnits === "imperial"
                    ? "border-tomato bg-card shadow-[2px_2px_0_0_var(--tomato)]"
                    : "border-ink bg-card"
                }`}
              >
                lb
              </button>
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-2">
            <NumberField id="me-kcal" label="Calories" value={kcal} onChange={setKcal} />
            <NumberField id="me-protein" label="Protein g" value={protein} onChange={setProtein} />
            <NumberField id="me-carbs" label="Carbs g" value={carbs} onChange={setCarbs} />
            <NumberField id="me-fat" label="Fat g" value={fat} onChange={setFat} />
          </div>

          {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
          {saved ? (
            <p className="font-sans text-sm text-pen">Saved.</p>
          ) : null}

          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="min-h-11 rounded-sm border-[1.5px] border-ink bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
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
        className="mt-1 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-paper px-3"
      />
    </label>
  );
}
