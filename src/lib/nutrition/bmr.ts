/** Mifflin–St Jeor BMR. W kg, H cm, A years. */

export type Sex = "male" | "female";

/** Pass `on` explicitly — avoid `new Date()` defaults (blocks Cache Components prerender). */
export function ageFromBirthDate(birthDate: Date, on: Date): number {
  let age = on.getFullYear() - birthDate.getFullYear();
  const month = on.getMonth() - birthDate.getMonth();
  if (month < 0 || (month === 0 && on.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

export function mifflinStJeor(input: {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sex: Sex;
}): number {
  const { weightKg, heightCm, ageYears, sex } = input;
  const s = sex === "male" ? 5 : -161;
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears + s;
}
