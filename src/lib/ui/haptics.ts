export function tapHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator === "undefined") return;
  if (typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers expose vibrate but reject the call.
  }
}
