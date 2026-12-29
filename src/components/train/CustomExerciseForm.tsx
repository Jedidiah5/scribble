"use client";

import { useState, useTransition } from "react";

import { saveCustomExercise } from "@/lib/train/exercises";
import {
  EQUIPMENT,
  EXERCISE_TYPES,
  MUSCLE_GROUPS,
  type ExerciseSummary,
} from "@/lib/train/types";

type Props = {
  onSaved: (exercise: ExerciseSummary) => void;
  onCancel: () => void;
};

export function CustomExerciseForm({ onSaved, onCancel }: Props) {
  const [name, setName] = useState("");
  const [muscle, setMuscle] = useState<string>("");
  const [equipment, setEquipment] = useState<string>("");
  const [type, setType] = useState<(typeof EXERCISE_TYPES)[number]>("weight_reps");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveCustomExercise({
        name,
        muscle_group: muscle
          ? (muscle as (typeof MUSCLE_GROUPS)[number])
          : null,
        equipment: equipment
          ? (equipment as (typeof EQUIPMENT)[number])
          : null,
        type,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved(result.exercise);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-sans text-3xl font-semibold tracking-tight text-ink">Custom exercise</h2>
      <p className="font-sans text-sm text-muted">Private to you.</p>

      <label className="block" htmlFor="ex-name">
        <span className="font-sans text-sm font-semibold">Name</span>
        <input
          id="ex-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
        />
      </label>

      <label className="block" htmlFor="ex-muscle">
        <span className="font-sans text-sm font-semibold">Muscle group</span>
        <select
          id="ex-muscle"
          value={muscle}
          onChange={(e) => setMuscle(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
        >
          <option value="">—</option>
          {MUSCLE_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>

      <label className="block" htmlFor="ex-equip">
        <span className="font-sans text-sm font-semibold">Equipment</span>
        <select
          id="ex-equip"
          value={equipment}
          onChange={(e) => setEquipment(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
        >
          <option value="">—</option>
          {EQUIPMENT.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>

      <label className="block" htmlFor="ex-type">
        <span className="font-sans text-sm font-semibold">Type</span>
        <select
          id="ex-type"
          value={type}
          onChange={(e) =>
            setType(e.target.value as (typeof EXERCISE_TYPES)[number])
          }
          className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
        >
          {EXERCISE_TYPES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 flex-1 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="min-h-11 flex-[1.4] rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
