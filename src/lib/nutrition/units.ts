export function kgFromLb(lb: number): number {
  return lb * 0.45359237;
}

export function lbFromKg(kg: number): number {
  return kg / 0.45359237;
}

export function cmFromIn(inches: number): number {
  return inches * 2.54;
}

export function inFromCm(cm: number): number {
  return cm / 2.54;
}

export type WeightUnit = "kg" | "lb";

export function weightUnitFromProfile(
  units: string | null | undefined,
): WeightUnit {
  return units === "imperial" ? "lb" : "kg";
}

export function profileUnitsFromWeight(
  unit: WeightUnit,
): "metric" | "imperial" {
  return unit === "lb" ? "imperial" : "metric";
}

export function displayWeight(kg: number, unit: WeightUnit): number {
  const value = unit === "lb" ? lbFromKg(kg) : kg;
  return Math.round(value * 10) / 10;
}

export function storeWeightKg(value: number, unit: WeightUnit): number {
  return unit === "lb" ? kgFromLb(value) : value;
}
