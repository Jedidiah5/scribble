export type FigureSex = "male" | "female";

/** TalktoFit bodies follow profile sex. Unset defaults to male. */
export function figureSex(sex: string | null | undefined): FigureSex {
  return sex === "female" ? "female" : "male";
}

export function muscleMapModelUrl(sex: FigureSex): string {
  return sex === "female" ? "/models/muscle-map.glb" : "/models/muscle-map-male.glb";
}
