"use client";

import { useSyncExternalStore } from "react";

/** Where someone lives, which decides whose foods come first. */
export type Country = "NG" | "UK" | "US" | "CA" | "OTHER";

const KEY = "scribble-country";
const CHANGED = "scribble:country";
const COUNTRIES: readonly string[] = ["NG", "UK", "US", "CA", "OTHER"] satisfies Country[];

const US_CITIES =
  /^America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Menominee|Kentucky\/.+|Indiana\/.+|North_Dakota\/.+|Louisville|Indianapolis|Fort_Wayne|Shiprock)$|^Pacific\/Honolulu$|^US\//;
const CA_CITIES =
  /^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Calgary|Moncton|Glace_Bay|Goose_Bay|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Yellowknife|Whitehorse|Dawson|Dawson_Creek|Fort_Nelson|Creston|Swift_Current|Thunder_Bay|Nipigon|Rainy_River|Pangnirtung|Atikokan|Blanc-Sablon|Coral_Harbour)$|^Canada\//;

/** The phone's clock says where it is. Its language often says nothing: most are set to American English. */
export function countryFromClock(timeZone: string | undefined): Country {
  if (!timeZone) return "OTHER";
  if (timeZone === "Africa/Lagos") return "NG";
  if (/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$|^GB/.test(timeZone)) return "UK";
  if (US_CITIES.test(timeZone)) return "US";
  if (CA_CITIES.test(timeZone)) return "CA";
  return "OTHER";
}

/** What they picked on Me, or a guess until then. */
export function readCountry(): Country {
  if (typeof window === "undefined") return "OTHER";
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && COUNTRIES.includes(saved)) return saved as Country;
  } catch {
    // Storage blocked: the guess still works.
  }
  return countryFromClock(Intl.DateTimeFormat().resolvedOptions().timeZone);
}

export function saveCountry(country: Country) {
  try {
    localStorage.setItem(KEY, country);
  } catch {
    // It stays a guess.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function watch(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

export function useCountry(): Country {
  return useSyncExternalStore(watch, readCountry, () => "OTHER");
}
