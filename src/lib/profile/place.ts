import type { Country } from "./country";

const CODES: Record<Country, string | null> = { NG: "NG", UK: "GB", US: "US", CA: "CA", OTHER: null };

const code = (value: string | null | undefined, pattern: RegExp) => {
  const text = value?.trim().toUpperCase() ?? "";
  return pattern.test(text) ? text : null;
};

/**
 * Where to count someone. What they picked wins. The connection fills in the
 * country when they picked none, and the state when it is in the same country.
 */
export function placeOf(
  country: Country,
  connection: { country: string | null; region: string | null },
): { country: string | null; region: string | null } {
  const from = code(connection.country, /^[A-Z]{2}$/);
  const lives = CODES[country] ?? from;
  const region = lives && lives === from ? code(connection.region, /^[A-Z0-9]{1,3}$/) : null;
  return { country: lives, region };
}
