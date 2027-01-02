"use client";

import { preloadShipped } from "@/lib/food/server-catalog";
import { saveCountry, useCountry, type Country } from "@/lib/profile/country";
import { PickList } from "./PickList";

export const COUNTRIES: { id: Country; label: string }[] = [
  { id: "NG", label: "Nigeria" },
  { id: "UK", label: "United Kingdom" },
  { id: "US", label: "United States" },
  { id: "CA", label: "Canada" },
  { id: "OTHER", label: "Somewhere else" },
];

/** Whose foods come first when you search. Guessed from the phone until picked. */
export function CountryPicker({ onPicked }: { onPicked: () => void }) {
  return (
    <PickList
      title="Where you live"
      detail="We’ll show foods from your country first."
      options={COUNTRIES}
      value={useCountry()}
      onPick={(country) => {
        saveCountry(country);
        void preloadShipped();
        onPicked();
      }}
    />
  );
}
