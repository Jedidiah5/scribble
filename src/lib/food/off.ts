import { z } from "zod";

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

const offProductSchema = z.object({
  code: z.string().optional(),
  product_name: z.string().optional().nullable(),
  product_name_en: z.string().optional().nullable(),
  brands: z.string().optional().nullable(),
  nutriments: offNutrimentsSchema.optional(),
  countries_tags: z.array(z.string()).optional(),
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
};

function offUserAgent(): string {
  const contact = process.env.NEXT_PUBLIC_OFF_CONTACT?.trim() || "unknown@scribble.app";
  return `Scribble/0.1 (${contact})`;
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

  const name =
    product.product_name?.trim() ||
    product.product_name_en?.trim() ||
    null;
  if (!name) return null;

  return {
    barcode,
    name,
    brand: product.brands?.split(",")[0]?.trim() || null,
    region: mapRegion(product.countries_tags),
    kcal_per_100g: kcal,
    protein_per_100g: protein,
    carbs_per_100g: carbs,
    fat_per_100g: fat,
    fibre_per_100g: n.fiber_100g ?? n.fibre_100g ?? 0,
    source_ref: `off:${barcode}`,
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
    "countries_tags",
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
