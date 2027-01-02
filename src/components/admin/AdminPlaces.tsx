import type { groupPlaces } from "@/lib/admin/places";

/** How many accounts are in each country and state. Counts only. */
export function AdminPlaces({ places }: { places: ReturnType<typeof groupPlaces> | null }) {
  return (
    <section className="surface p-5">
      <h2 className="text-xl font-bold tracking-tight text-ink">Where people are</h2>
      {places == null ? (
        <p className="mt-1 text-[15px] text-muted">Not available yet. The database needs its latest update.</p>
      ) : null}
      {places && places.countries.length === 0 ? (
        <p className="mt-1 text-[15px] text-muted">Countries show up as people open the app.</p>
      ) : null}
      <ul className="mt-2 divide-y divide-line">
        {places?.countries.map((country) => (
          <li key={country.name} className="py-3">
            <p className="flex items-baseline justify-between gap-3 text-[17px] font-semibold text-ink">
              <span>{country.name}</span>
              <span className="tabular-nums">{country.people}</span>
            </p>
            {country.states.map((state) => (
              <p key={state.name} className="mt-1 flex justify-between gap-3 text-[15px] text-muted">
                <span>{state.name}</span>
                <span className="tabular-nums">{state.people}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      {places && places.unknown > 0 ? (
        <p className="mt-2 text-[15px] text-muted">
          {places.unknown} not known yet. They count once they open the app again.
        </p>
      ) : null}
    </section>
  );
}
