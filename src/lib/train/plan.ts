/** Scribby's workout plans. Plain rules, so they are free, instant and the same every time. */
export type Place = "gym" | "home";
export type Level = "new" | "some" | "regular";
export type BodyPart = "Legs" | "Chest" | "Back" | "Shoulders" | "Arms" | "Core";
export type Focus = BodyPart | "even";
export type Cardio = "none" | "after" | "own-day";

export type PlanAnswers = {
  place: Place;
  level: Level;
  /** Days they can train, 0 is Monday. One to six of them, in order. */
  days: number[];
  focus: Focus;
  cardio: Cardio;
};

export type PlannedExercise = {
  slot: Slot;
  name: string;
  parts: BodyPart[];
  sets: number;
  /** Seconds when `timed`. */
  reps: number;
  timed: boolean;
  rest_s: number;
};

export type PlannedWorkout = {
  name: string;
  day: number;
  exercises: PlannedExercise[];
  minutes: number;
};

export type WorkoutPlan = {
  workouts: PlannedWorkout[];
  /** How many days a week each part is trained. */
  times: { part: BodyPart; count: number }[];
  /** The day for cardio on its own, when there is one. */
  cardioDay: number | null;
};

/** How many times an exercise was swapped, by `swapKey`. */
export type Swaps = Record<string, number>;

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
export const BODY_PARTS: BodyPart[] = ["Legs", "Chest", "Back", "Shoulders", "Arms", "Core"];
export const MAX_DAYS = 6;
const CARDIO_MINUTES = 10;
/** One set with its rest and the walk to the next thing. */
const MINUTES_PER_SET = 2.7;

/** The best days for a number of workouts, when they have not said otherwise. */
export const USUAL_DAYS: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

type Slot =
  | "squat"
  | "hinge"
  | "glute"
  | "quad"
  | "calf"
  | "chest"
  | "chest2"
  | "press"
  | "side"
  | "rear"
  | "pull"
  | "row"
  | "bi"
  | "tri"
  | "core";

type SlotInfo = {
  /** What it trains, main part first. */
  parts: BodyPart[];
  /** The easiest to learn comes first. */
  gym: string[];
  home: string[];
  /** A big lift: fewer reps, more rest. */
  big?: true;
};

const SLOTS: Record<Slot, SlotInfo> = {
  squat: { parts: ["Legs"], big: true, gym: ["Leg Press", "Back Squat", "Goblet Squat"], home: ["Goblet Squat", "Walking Lunge", "Bodyweight Squat"] },
  hinge: { parts: ["Legs"], big: true, gym: ["Leg Curl", "Romanian Deadlift"], home: ["Dumbbell Stiff-Leg Deadlift", "Glute Bridge"] },
  glute: { parts: ["Legs"], big: true, gym: ["Hip Thrust", "Walking Lunge"], home: ["Glute Bridge", "Reverse Lunge"] },
  quad: { parts: ["Legs"], gym: ["Leg Extension", "Walking Lunge", "Front Squat"], home: ["Reverse Lunge", "Bodyweight Squat"] },
  calf: { parts: ["Legs"], gym: ["Standing Calf Raise", "Seated Calf Raise"], home: ["Single-Leg Calf Raise", "Dumbbell Single-Leg Calf Raise"] },
  chest: { parts: ["Chest", "Arms"], big: true, gym: ["Incline Dumbbell Press", "Barbell Bench Press"], home: ["Knee Push-Up", "Push-Up"] },
  chest2: { parts: ["Chest"], gym: ["Cable Crossover", "Dumbbell Fly"], home: ["Incline Push-Up", "Wide Push-Up"] },
  press: { parts: ["Shoulders", "Arms"], big: true, gym: ["Dumbbell Shoulder Press", "Overhead Press"], home: ["Dumbbell Shoulder Press", "Arnold Press"] },
  side: { parts: ["Shoulders"], gym: ["Lateral Raise", "Rear Delt Fly"], home: ["Lateral Raise", "Rear Delt Fly"] },
  rear: { parts: ["Shoulders"], gym: ["Face Pull", "Rear Delt Fly"], home: ["Rear Delt Fly", "Lateral Raise"] },
  pull: { parts: ["Back", "Arms"], big: true, gym: ["Lat Pulldown", "Pull-Up"], home: ["Single-Arm Dumbbell Row", "Dumbbell Row"] },
  row: { parts: ["Back", "Arms"], big: true, gym: ["Seated Cable Row", "Barbell Row", "Dumbbell Row"], home: ["Dumbbell Row", "Single-Arm Dumbbell Row", "Superman"] },
  bi: { parts: ["Arms"], gym: ["Dumbbell Curl", "Hammer Curl", "Barbell Curl"], home: ["Dumbbell Curl", "Hammer Curl"] },
  tri: { parts: ["Arms"], gym: ["Tricep Pushdown", "Overhead Tricep Extension"], home: ["Overhead Tricep Extension", "Diamond Push-Up"] },
  core: { parts: ["Core"], gym: ["Plank", "Hanging Knee Raise", "Cable Crunch"], home: ["Plank", "Dead Bug"] },
};

type Template = { name: string; slots: Slot[]; second?: true };

const FULL_A: Template = { name: "Full body", slots: ["squat", "chest", "row", "hinge", "side", "core"] };
const FULL_B: Template = { name: "Full body", slots: ["glute", "press", "pull", "quad", "chest2", "core"], second: true };
const FULL_C: Template = { name: "Full body", slots: ["squat", "chest", "pull", "hinge", "side", "core"], second: true };
const UPPER_A: Template = { name: "Upper", slots: ["chest", "row", "press", "pull", "tri", "bi"] };
const UPPER_B: Template = { name: "Upper", slots: ["press", "pull", "chest", "row", "side", "bi"], second: true };
const LOWER_A: Template = { name: "Lower", slots: ["squat", "hinge", "quad", "calf", "core"] };
const LOWER_B: Template = { name: "Lower", slots: ["glute", "squat", "hinge", "calf", "core"], second: true };
const PUSH: Template = { name: "Push", slots: ["chest", "press", "chest2", "side", "tri"] };
const PULL: Template = { name: "Pull", slots: ["pull", "row", "rear", "bi", "core"] };
const LEGS: Template = { name: "Legs", slots: ["squat", "hinge", "glute", "calf", "core"] };

const SPLITS: Record<number, Template[]> = {
  1: [FULL_A],
  2: [FULL_A, FULL_B],
  3: [FULL_A, FULL_B, FULL_C],
  4: [UPPER_A, LOWER_A, UPPER_B, LOWER_B],
  5: [UPPER_A, LOWER_A, PUSH, PULL, LEGS],
  6: [PUSH, PULL, LEGS, { ...PUSH, second: true }, { ...PULL, second: true }, { ...LEGS, second: true }],
};

/** What a focus adds to two of the week's workouts. */
const EXTRA: Record<BodyPart, Slot[]> = {
  Legs: ["glute", "quad"],
  Chest: ["chest2", "chest"],
  Back: ["pull", "row"],
  Shoulders: ["side", "rear"],
  Arms: ["bi", "tri"],
  Core: ["core"],
};
const FOCUS_DAYS = 2;

/** Includes the number of days, so moving a day off and back on keeps their swaps. */
export const swapKey = (days: number, workout: number, slot: Slot) => `${days}:${workout}:${slot}`;

export function cleanDays(days: number[]): number[] {
  const real = [...new Set(days)].filter((day) => Number.isInteger(day) && day >= 0 && day < 7);
  const sorted = real.sort((a, b) => a - b).slice(0, MAX_DAYS);
  return sorted.length > 0 ? sorted : USUAL_DAYS[3]!;
}

function pickExercises(
  slots: Slot[],
  template: Template,
  answers: PlanAnswers,
  swaps: Swaps,
  workout: number,
  boosted: BodyPart | null,
): PlannedExercise[] {
  const used = new Set<string>();
  return slots.map((slot, position) => {
    const info = SLOTS[slot];
    const choices = answers.place === "gym" ? info.gym : info.home;
    // New people repeat the same easy lifts. Everyone else gets variety.
    const start =
      answers.level === "new"
        ? 0
        : ((answers.level === "regular" ? 1 : 0) + (template.second ? 1 : 0)) % 2;
    const from = start + (swaps[swapKey(cleanDays(answers.days).length, workout, slot)] ?? 0);
    const name =
      choices.map((_, i) => choices[(from + i) % choices.length]!).find((n) => !used.has(n)) ??
      choices[from % choices.length]!;
    used.add(name);

    const usual = answers.level === "new" ? 2 : answers.level === "regular" && position < 2 ? 4 : 3;
    const timed = name === "Plank";
    return {
      slot,
      name,
      parts: info.parts,
      sets: usual + (boosted === info.parts[0] ? 1 : 0),
      reps: timed ? 30 : info.big ? (answers.level === "regular" ? 8 : 10) : 12,
      timed,
      rest_s: info.big && !timed ? 120 : 60,
    };
  });
}

export function buildPlan(answers: PlanAnswers, swaps: Swaps = {}): WorkoutPlan {
  const days = cleanDays(answers.days);
  const templates = SPLITS[days.length]!;
  const { focus } = answers;
  let extras = 0;

  const workouts = templates.map((template, i): PlannedWorkout => {
    const slots = [...template.slots];
    let boosted: BodyPart | null = null;
    if (
      focus !== "even" &&
      extras < FOCUS_DAYS &&
      slots.some((slot) => SLOTS[slot].parts[0] === focus)
    ) {
      const extra = EXTRA[focus].find((slot) => !slots.includes(slot));
      // No room for another exercise means another set of the ones there are.
      // Core stays last, when everything else is done.
      if (extra) slots.splice(slots.at(-1) === "core" ? -1 : slots.length, 0, extra);
      else boosted = focus;
      extras += 1;
    }
    const exercises = pickExercises(slots, template, answers, swaps, i, boosted);

    const same = templates.filter((other) => other.name === template.name);
    const letter = "ABC"[templates.slice(0, i).filter((other) => other.name === template.name).length];
    const sets = exercises.reduce((total, exercise) => total + exercise.sets, 0);
    const cardio = answers.cardio === "after" ? CARDIO_MINUTES : 0;
    return {
      name: same.length > 1 ? `${template.name} ${letter}` : template.name,
      day: days[i]!,
      exercises,
      minutes: Math.round((sets * MINUTES_PER_SET + cardio) / 5) * 5,
    };
  });

  return {
    workouts,
    times: BODY_PARTS.map((part) => ({
      part,
      count: workouts.filter((w) => w.exercises.some((e) => e.parts.includes(part))).length,
    })),
    cardioDay:
      answers.cardio === "own-day"
        ? ([0, 1, 2, 3, 4, 5, 6].find((day) => !days.includes(day)) ?? null)
        : null,
  };
}

/** Full body on two days running leaves no time to recover. */
export function backToBack(days: number[]): boolean {
  return days.length <= 3 && days.some((day) => days.includes((day + 1) % 7));
}

/** One line on what those days add up to. */
export function splitLine(days: number[], level: Level): string {
  if (level === "new" && days.length > 4) {
    return "That’s a lot to start with. Three days is plenty, and you can add more later.";
  }
  if (days.length > 1 && backToBack(days)) {
    return "Every part, every time. A rest day in between would help if you can manage it.";
  }
  return {
    1: "Full body, once. Every part gets trained once a week, and two days works better.",
    2: "Full body both days, so every part gets trained twice.",
    3: "Full body each time, so every part gets trained three times.",
    4: "Two upper days and two lower days. Every part, twice.",
    5: "Upper, lower, push, pull, legs. Every part, at least twice.",
    6: "Push, pull, legs, then again. Every part, twice, with one rest day.",
  }[days.length]!;
}

export const setsText = (exercise: Pick<PlannedExercise, "sets" | "reps" | "timed">) =>
  `${exercise.sets} sets of ${exercise.reps}${exercise.timed ? " seconds" : ""}`;
