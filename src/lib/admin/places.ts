import { z } from "zod";

const rowsSchema = z.array(
  z.object({
    country: z.string().nullable(),
    region: z.string().nullable(),
    people: z.coerce.number().int().min(0),
  }),
);

export type PlaceCount = { name: string; people: number };
export type CountryCount = PlaceCount & { states: PlaceCount[] };

const names = (text: string) =>
  Object.fromEntries(text.split("|").map((pair) => [pair.slice(0, pair.indexOf(" ")), pair.slice(pair.indexOf(" ") + 1)]));

/** Only the countries whose states people will look for. Others show their code. */
const STATES: Record<string, Record<string, string>> = {
  GB: names("ENG England|SCT Scotland|WLS Wales|NIR Northern Ireland"),
  NG: names(
    "AB Abia|AD Adamawa|AK Akwa Ibom|AN Anambra|BA Bauchi|BY Bayelsa|BE Benue|BO Borno|CR Cross River|DE Delta|EB Ebonyi|ED Edo|EK Ekiti|EN Enugu|FC Abuja|GO Gombe|IM Imo|JI Jigawa|KD Kaduna|KN Kano|KT Katsina|KE Kebbi|KO Kogi|KW Kwara|LA Lagos|NA Nasarawa|NI Niger|OG Ogun|ON Ondo|OS Osun|OY Oyo|PL Plateau|RI Rivers|SO Sokoto|TA Taraba|YO Yobe|ZA Zamfara",
  ),
  CA: names(
    "AB Alberta|BC British Columbia|MB Manitoba|NB New Brunswick|NL Newfoundland and Labrador|NS Nova Scotia|NT Northwest Territories|NU Nunavut|ON Ontario|PE Prince Edward Island|QC Quebec|SK Saskatchewan|YT Yukon",
  ),
  US: names(
    "AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC Washington DC|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming",
  ),
};

const most = (a: PlaceCount, b: PlaceCount) => b.people - a.people || a.name.localeCompare(b.name);

/** Countries with the most people first, each with its states. Unknown goes last. */
export function groupPlaces(value: unknown): { countries: CountryCount[]; unknown: number } {
  const english = new Intl.DisplayNames(["en-GB"], { type: "region" });
  const byCode = new Map<string, CountryCount>();
  let unknown = 0;
  for (const { country, region, people } of rowsSchema.parse(value ?? [])) {
    if (!country) {
      unknown += people;
      continue;
    }
    const row = byCode.get(country) ?? { name: english.of(country) ?? country, people: 0, states: [] };
    row.people += people;
    if (region) row.states.push({ name: STATES[country]?.[region] ?? region, people });
    byCode.set(country, row);
  }
  const countries = [...byCode.values()].sort(most);
  for (const row of countries) row.states.sort(most);
  return { countries, unknown };
}
