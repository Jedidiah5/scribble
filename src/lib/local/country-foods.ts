import type { Country } from "@/lib/profile/country";
import type { CatalogFood, CatalogPortion } from "./catalog-data";

/** ref, name, aliases, kcal, protein, carbs, fat, fibre (per 100 g), portions. Short, because there are thousands. */
export type CountryRow = [string, string, string[], number, number, number, number, number, [unit: string, grams: number][]];

export type CountryList = "us" | "ca";
export type Shipped = { foods: CatalogFood[]; portions: CatalogPortion[] };

/** The extra lists each country gets. Canada eats what the US does, and more. */
const LISTS: Partial<Record<Country, CountryList[]>> = { US: ["us"], CA: ["ca", "us"] };
export const listsFor = (country: Country): CountryList[] => LISTS[country] ?? [];

/** Whose foods come first, best first. */
const HOME: Partial<Record<Country, string[]>> = { NG: ["NG"], UK: ["UK"], US: ["US"], CA: ["CA", "US"] };
export const homeRegions = (country: Country): string[] => HOME[country] ?? [];

/** The lists someone does not have, for when they type a food from there. */
export const listsElsewhere = (country: Country): CountryList[] =>
  (["us", "ca"] as const).filter((list) => !listsFor(country).includes(list));

const KINDS = {
  us: { digit: "1", region: "US", source: "usda", ref: "usda:" },
  ca: { digit: "2", region: "CA", source: "user", ref: "cnf:" },
} as const;

const ID_START = "5c81bb1e-0000-5000-8000-";
const idFor = (list: CountryList, ref: string) => `${ID_START}${KINDS[list].digit}${ref.padStart(11, "0")}`;

/** Which extra list a food id comes from, read from the id itself. */
export function listOf(id: string): CountryList | null {
  if (!id.startsWith(ID_START)) return null;
  const digit = id[ID_START.length];
  return digit === "1" ? "us" : digit === "2" ? "ca" : null;
}

export function unpack(list: CountryList, rows: CountryRow[]): Shipped {
  const kind = KINDS[list];
  const portions: CatalogPortion[] = [];
  const foods = rows.map(([ref, name, aliases, kcal, protein, carbs, fat, fibre, sizes]): CatalogFood => {
    const id = idFor(list, ref);
    for (const [i, [unit, grams]] of sizes.entries()) {
      portions.push({ id: `${id.slice(0, 9)}${String(i + 1).padStart(4, "0")}${id.slice(13)}`, foodId: id, unit_name: unit, grams, calibrated: false });
    }
    return {
      id,
      name,
      brand: null,
      aliases,
      region: kind.region,
      source: kind.source,
      source_ref: `${kind.ref}${ref}`,
      confidence: "lab",
      kcal_per_100g: kcal,
      protein_per_100g: protein,
      carbs_per_100g: carbs,
      fat_per_100g: fat,
      fibre_per_100g: fibre,
      is_recipe: false,
      cooked_yield_g: null,
    };
  });
  return { foods, portions };
}

const loaded = new Map<CountryList, Promise<Shipped>>();

/** Fetched once, and only on phones that need it. */
export function loadCountryList(list: CountryList): Promise<Shipped> {
  const known = loaded.get(list);
  if (known) return known;
  const file = list === "us" ? import("./data/foods-us.json") : import("./data/foods-ca.json");
  const work = file.then((data) => unpack(list, data.default as unknown as CountryRow[]));
  loaded.set(list, work);
  work.catch(() => loaded.delete(list));
  return work;
}
