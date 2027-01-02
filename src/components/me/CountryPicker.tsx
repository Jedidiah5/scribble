"use client";

import { preloadShipped } from "@/lib/food/server-catalog";
import { saveCountry, useCountry, type Country } from "@/lib/profile/country";

const COUNTRIES: { id: Country; name: string }[] = [
  { id: "NG", name: "Nigeria" },
  { id: "UK", name: "United Kingdom" },
  { id: "US", name: "United States" },
  { id: "CA", name: "Canada" },
  { id: "OTHER", name: "Somewhere else" },
];

/** Whose foods come first when you search. Guessed from the phone until picked. */
export function CountryPicker() {
  const country = useCountry();
  return (
    <section className="surface p-5">
      <label htmlFor="country" className="block text-xl font-bold tracking-tight text-ink">
        Where you live
      </label>
      {country !== "OTHER" ? (
        <p className="mt-1 text-[15px] text-muted">We’ll show foods from your country first.</p>
      ) : null}
      <select
        id="country"
        value={country}
        onChange={(event) => {
          saveCountry(event.target.value as Country);
          void preloadShipped();
        }}
        className="field mt-4 min-h-12 w-full rounded-2xl px-3 text-base font-medium"
      >
        {COUNTRIES.map((row) => (
          <option key={row.id} value={row.id}>
            {row.name}
          </option>
        ))}
      </select>
    </section>
  );
}
