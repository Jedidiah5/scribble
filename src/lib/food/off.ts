import { z } from "zod";

import { packPortions, type CountPortion } from "./count-portions";
import { cleanProductName } from "./product-name";

/**
 * Open Food Facts product lookup — client only, by barcode (never type-ahead).
 * User-Agent: Scribble/0.1 (<NEXT_PUBLIC_OFF_CONTACT>)
 * Note: browsers may strip User-Agent; we still set it as CONTEXT requires.
 */

const offNutrimentsSchema = z
  .object({
    "energy-kcal_100g": z.number().optional(),
    energy_kcal_100g: z.number().optional(),
    proteins_100g: z.number().optional(),
    carbohydrates_100g: z.number().optional(),
    fat_100g: z.number().optional(),
    fiber_100g: z.number().optional(),
    fibre_100g: z.number().optional(),
  })
  .passthrough();

/** Open Food Facts sends these as a number or as text. */
const looseNumber = z.coerce.number().nonnegative().nullish().catch(null);

const offProductSchema = z.object({
  code: z.string().optional(),
  product_name: z.string().optional().nullable(),
  product_name_en: z.string().optional().nullable(),
  brands: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .nullable(),
  nutriments: offNutrimentsSchema.optional(),
  serving_size: z.string().nullish().catch(null),
  serving_quantity: looseNumber,
  product_quantity: looseNumber,
  countries_tags: z.array(z.string()).optional(),
  categories_tags: z.array(z.string()).nullish().catch(null),
});

const offSearchSchema = z.object({
  hits: z.array(offProductSchema).default([]),
});

const offResponseSchema = z.object({
  status: z.number(),
  code: z.string().optional(),
  product: offProductSchema.optional(),
});

export type OffMappedFood = {
  barcode: string;
  name: string;
  brand: string | null;
  region: "UK" | "US" | "NG" | "OTHER";
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  source_ref: string;
  /** What the pack says one slice, biscuit or can weighs. */
  portions?: CountPortion[];
};

function offUserAgent(): string {
  const contact = process.env.NEXT_PUBLIC_OFF_CONTACT?.trim() || "unknown@scribble.app";
  return `Scribble/0.1 (${contact})`;
}

function firstBrand(
  brands: string | string[] | null | undefined,
): string | null {
  if (!brands) return null;
  const raw = Array.isArray(brands) ? brands[0] : brands.split(",")[0];
  const cleaned = raw?.replace(/^xx:/i, "").trim();
  return cleaned || null;
}

function mapRegion(tags: string[] | undefined): OffMappedFood["region"] {
  const joined = (tags ?? []).join(" ").toLowerCase();
  if (joined.includes("united-kingdom") || joined.includes("en:uk")) return "UK";
  if (joined.includes("united-states") || joined.includes("en:us")) return "US";
  if (joined.includes("nigeria") || joined.includes("en:ng")) return "NG";
  return "OTHER";
}

export function mapOffProduct(
  barcode: string,
  product: z.infer<typeof offProductSchema>,
): OffMappedFood | null {
  const n = product.nutriments;
  if (!n) return null;

  const kcal = n["energy-kcal_100g"] ?? n.energy_kcal_100g;
  const protein = n.proteins_100g;
  const carbs = n.carbohydrates_100g;
  const fat = n.fat_100g;
  if (
    kcal == null ||
    protein == null ||
    carbs == null ||
    fat == null ||
    !Number.isFinite(kcal)
  ) {
    return null;
  }

  const typed = product.product_name?.trim() || product.product_name_en?.trim();
  if (!typed) return null;
  const name = cleanProductName(typed);

  return {
    barcode,
    name,
    brand: firstBrand(product.brands),
    region: mapRegion(product.countries_tags),
    kcal_per_100g: kcal,
    protein_per_100g: protein,
    carbs_per_100g: carbs,
    fat_per_100g: fat,
    fibre_per_100g: n.fiber_100g ?? n.fibre_100g ?? 0,
    source_ref: `off:${barcode}`,
    portions: packPortions({
      name,
      categories: product.categories_tags ?? [],
      servingSize: product.serving_size,
      servingGrams: product.serving_quantity,
      packGrams: product.product_quantity,
    }),
  };
}

/** Fetch a single product by barcode. Debounce at the call site. */
export async function fetchOffByBarcode(
  barcode: string,
): Promise<
  | { ok: true; food: OffMappedFood }
  | { ok: false; reason: "not_found" | "incomplete" | "error"; message: string }
> {
  const code = barcode.replace(/\D/g, "");
  if (code.length < 8) {
    return { ok: false, reason: "error", message: "Barcode too short" };
  }

  const fields = [
    "code",
    "product_name",
    "product_name_en",
    "brands",
    "nutriments",
    "serving_size",
    "serving_quantity",
    "product_quantity",
    "countries_tags",
    "categories_tags",
  ].join(",");

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": offUserAgent(),
      },
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: "error",
        message: `Open Food Facts HTTP ${res.status}`,
      };
    }

    const json: unknown = await res.json();
    const parsed = offResponseSchema.safeParse(json);
    if (!parsed.success) {
      return { ok: false, reason: "error", message: "Unexpected OFF response" };
    }

    if (parsed.data.status !== 1 || !parsed.data.product) {
      return { ok: false, reason: "not_found", message: "Product not in Open Food Facts" };
    }

    const food = mapOffProduct(code, parsed.data.product);
    if (!food) {
      return {
        ok: false,
        reason: "incomplete",
        message: "OFF product missing name or macros per 100 g",
      };
    }

    return { ok: true, food };
  } catch (err) {
    return {
      ok: false,
      reason: "error",
      message: err instanceof Error ? err.message : "OFF request failed",
    };
  }
}

/**
 * Full-text OFF search via Search-a-licious. Used as a search fallback,
 * not as type-ahead on every keystroke (callers debounce).
 */
export async function searchOffFoods(
  query: string,
  pageSize = 8,
): Promise<OffMappedFood[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const url = new URL("https://search.openfoodfacts.org/search");
  url.searchParams.set("q", q);
  url.searchParams.set("page_size", String(Math.min(Math.max(pageSize, 1), 12)));
  url.searchParams.set(
    "fields",
    "code,product_name,product_name_en,brands,nutriments,countries_tags",
  );

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": offUserAgent(),
      },
    });
    if (!res.ok) {
      console.info("Open Food Facts search HTTP", res.status);
      return [];
    }
    const json: unknown = await res.json();
    const parsed = offSearchSchema.safeParse(json);
    if (!parsed.success) {
      console.info("Unexpected Open Food Facts search response");
      return [];
    }

    const out: OffMappedFood[] = [];
    const seen = new Set<string>();
    for (const product of parsed.data.hits) {
      const code = product.code?.replace(/\D/g, "") ?? "";
      if (code.length < 8 || seen.has(code)) continue;
      const food = mapOffProduct(code, product);
      if (!food) continue;
      seen.add(code);
      out.push(food);
      if (out.length >= pageSize) break;
    }
    return out;
  } catch (err) {
    console.info("Open Food Facts search failed", err);
    return [];
  }
}
