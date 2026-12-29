/** Keep digits and at most one decimal point while a weight field is edited. */
export function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot === -1) return cleaned;
  return (
    cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "")
  );
}

/** Keep digits only while a reps field is edited. */
export function sanitizeIntegerInput(raw: string): string {
  return raw.replace(/\D/g, "");
}

/**
 * Parse a draft string for persistence. Incomplete values such as "" and "."
 * stay unset so the field can keep showing the in-progress text.
 */
export function parseNumericDraft(raw: string): number | null {
  if (raw === "" || raw === ".") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
