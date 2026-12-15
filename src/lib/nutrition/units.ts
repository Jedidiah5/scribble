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
