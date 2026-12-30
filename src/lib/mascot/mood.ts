export type MascotMode = "today" | "welcome" | "finish";
export type MascotMood = "sleepy" | "steady" | "proud";

/** `happiness` is the average of today's calorie, protein and step goals, 0 to 1. */
export function mascotMood(mode: MascotMode, happiness: number): MascotMood {
  if (mode !== "today") return "steady";
  if (happiness < 0.03) return "sleepy";
  return happiness >= 0.995 ? "proud" : "steady";
}
