export const MUSCLE_MAP_GROUPS = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "forearms",
  "core",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
] as const;

export type MuscleMapGroup = (typeof MUSCLE_MAP_GROUPS)[number];

export const MUSCLE_MAP_LABELS: Record<MuscleMapGroup, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  biceps: "Biceps",
  triceps: "Triceps",
  forearms: "Forearms",
  core: "Core",
  quads: "Quads",
  hamstrings: "Hamstrings",
  glutes: "Glutes",
  calves: "Calves",
};

/** For "Quad exercises". Biceps and triceps keep their s. */
export const MUSCLE_EXERCISE_LABELS: Record<MuscleMapGroup, string> = {
  ...MUSCLE_MAP_LABELS,
  shoulders: "Shoulder",
  forearms: "Forearm",
  quads: "Quad",
  hamstrings: "Hamstring",
  glutes: "Glute",
  calves: "Calf",
};

/** GLB `_MUSCLE` attribute: 0 is skin, then groups in MUSCLE_MAP_GROUPS order. */
export const MUSCLE_MAP_ATTRIBUTE: Record<number, MuscleMapGroup | null> = {
  0: null,
  1: "chest",
  2: "back",
  3: "shoulders",
  4: "biceps",
  5: "triceps",
  6: "forearms",
  7: "core",
  8: "quads",
  9: "hamstrings",
  10: "glutes",
  11: "calves",
};

export type WeeklySetInput = {
  muscleGroup: string | null;
  completedAt: string | null;
  isWarmup: boolean;
  endedAt: string;
};

export type MuscleWeekStat = {
  sets: number;
  lastTrainedAt: string | null;
  daysAgo: number | null;
  intensity: number;
};

export type MuscleWeekSummary = Record<MuscleMapGroup, MuscleWeekStat>;

export function isMuscleMapGroup(value: string): value is MuscleMapGroup {
  return (MUSCLE_MAP_GROUPS as readonly string[]).includes(value);
}

/** Map Scribble exercise muscle groups onto the 3D figure. */
export function toMuscleMapGroup(
  raw: string | null | undefined,
): MuscleMapGroup | null {
  if (!raw) return null;
  const group = raw.trim().toLowerCase();
  if (group === "arms") return "biceps";
  if (isMuscleMapGroup(group)) return group;
  return null;
}

/** Library / picker muscle_group values that belong to a figure group. */
export function libraryMusclesForFilter(filter: MuscleMapGroup): string[] {
  return [filter];
}

export function exerciseMatchesMuscleFilter(
  muscleGroup: string | null | undefined,
  filter: MuscleMapGroup | null,
): boolean {
  if (!filter) return true;
  return toMuscleMapGroup(muscleGroup) === filter;
}

export function daysAgoFrom(iso: string, now: Date): number {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return Number.POSITIVE_INFINITY;
  return Math.max(0, (now.getTime() - then) / 86_400_000);
}

export function isWithinLastDays(
  iso: string,
  now: Date,
  windowDays = 7,
): boolean {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return false;
  const age = now.getTime() - then;
  return age >= 0 && age <= windowDays * 86_400_000;
}

/**
 * Shade trained muscles from light charcoal toward deep black.
 * Untrained groups stay at 0.
 */
export function muscleShadeIntensity(
  sets: number,
  daysAgo: number | null,
): number {
  if (!Number.isFinite(sets) || sets <= 0 || daysAgo == null) return 0;
  if (!Number.isFinite(daysAgo) || daysAgo < 0) return 0;
  const recency = Math.max(0, 1 - daysAgo / 7);
  const volume = Math.min(1, sets / 12);
  return Math.min(1, 0.35 + 0.4 * volume + 0.25 * recency);
}

function emptyStat(): MuscleWeekStat {
  return { sets: 0, lastTrainedAt: null, daysAgo: null, intensity: 0 };
}

export function emptyMuscleWeekSummary(): MuscleWeekSummary {
  return {
    chest: emptyStat(),
    back: emptyStat(),
    shoulders: emptyStat(),
    biceps: emptyStat(),
    triceps: emptyStat(),
    forearms: emptyStat(),
    core: emptyStat(),
    quads: emptyStat(),
    hamstrings: emptyStat(),
    glutes: emptyStat(),
    calves: emptyStat(),
  };
}

/**
 * Count completed working sets from the last 7 days and shade by recency.
 * Warm-ups, incomplete sets, and sessions outside the window are ignored.
 */
export function summarizeMuscleWeek(
  rows: WeeklySetInput[],
  now = new Date(),
  windowDays = 7,
): MuscleWeekSummary {
  const summary = emptyMuscleWeekSummary();
  const windowMs = windowDays * 86_400_000;

  for (const row of rows) {
    if (row.isWarmup || !row.completedAt) continue;
    const ended = new Date(row.endedAt).getTime();
    if (!Number.isFinite(ended)) continue;
    const age = now.getTime() - ended;
    if (age < 0 || age > windowMs) continue;

    const group = toMuscleMapGroup(row.muscleGroup);
    if (!group) continue;

    const stat = summary[group];
    stat.sets += 1;
    if (!stat.lastTrainedAt || row.endedAt > stat.lastTrainedAt) {
      stat.lastTrainedAt = row.endedAt;
    }
  }

  for (const group of MUSCLE_MAP_GROUPS) {
    const stat = summary[group];
    if (stat.sets === 0 || !stat.lastTrainedAt) continue;
    stat.daysAgo = daysAgoFrom(stat.lastTrainedAt, now);
    stat.intensity = muscleShadeIntensity(stat.sets, stat.daysAgo);
  }

  return summary;
}
