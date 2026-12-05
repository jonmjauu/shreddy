/**
 * External food databases. Everything is normalised to per-100 g values.
 * - Open Food Facts: free, no key; best for branded/barcoded products.
 * - USDA FoodData Central: free key (DEMO_KEY works at low volume); best for generic foods.
 * Network calls time out quickly and fail soft, so search still returns local foods offline.
 */
import type { FoodSource } from "@/lib/storage/types";

export type FoodResult = {
  source: FoodSource;
  externalId: string | null;
  name: string;
  brand: string | null;
  barcode: string | null;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  /** Grams in one serving, when the source knows it. */
  servingG: number | null;
};

const USER_AGENT = "Shreddy/0.1 (self-hosted nutrition tracker)";
const TIMEOUT_MS = 6000;
const round1 = (n: number) => Math.round(n * 10) / 10;
const numOrNull = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v)
    ? v
    : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))
      ? Number(v)
      : null;

// ---------- Open Food Facts ----------

type OffProduct = {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  serving_quantity?: number | string;
  nutriments?: Record<string, unknown>;
};

export function parseOffProduct(p: OffProduct): FoodResult | null {
  const n = p.nutriments ?? {};
  const name = (p.product_name || p.product_name_en || "").trim();
  let kcal = numOrNull(n["energy-kcal_100g"]);
  if (kcal === null) {
    const kj = numOrNull(n["energy-kj_100g"]) ?? numOrNull(n["energy_100g"]);
    kcal = kj === null ? null : kj / 4.184;
  }
  const protein = numOrNull(n["proteins_100g"]);
  const carbs = numOrNull(n["carbohydrates_100g"]);
  const fat = numOrNull(n["fat_100g"]);
  if (
    !name ||
    kcal === null ||
    protein === null ||
    carbs === null ||
    fat === null
  )
    return null;
  const fiber = numOrNull(n["fiber_100g"]);
  const serving = numOrNull(p.serving_quantity);
  return {
    source: "off",
    externalId: p.code ?? null,
    name,
    brand: p.brands?.split(",")[0]?.trim() || null,
    barcode: p.code ?? null,
    kcal: Math.round(kcal),
    proteinG: round1(protein),
    carbsG: round1(carbs),
    fatG: round1(fat),
    fiberG: fiber === null ? null : round1(fiber),
    servingG: serving && serving > 0 ? serving : null,
  };
}

const OFF_FIELDS =
  "code,product_name,product_name_en,brands,serving_quantity,nutriments";

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return res.json();
}

export async function searchOpenFoodFacts(
  query: string,
  limit = 10,
): Promise<FoodResult[]> {
  const url =
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}` +
    `&search_simple=1&action=process&json=1&page_size=${limit}&fields=${OFF_FIELDS}`;
  const body = (await getJson(url)) as { products?: OffProduct[] };
  return (body.products ?? [])
    .map(parseOffProduct)
    .filter((r): r is FoodResult => r !== null);
}

export async function lookupBarcode(
  barcode: string,
): Promise<FoodResult | null> {
  if (!/^\d{6,14}$/.test(barcode)) return null;
  const body = (await getJson(
    `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${OFF_FIELDS}`,
  )) as { status?: number; product?: OffProduct };
  return body.status === 1 && body.product
    ? parseOffProduct({ code: barcode, ...body.product })
    : null;
}

// ---------- USDA FoodData Central ----------

type UsdaNutrient = {
  nutrientId?: number;
  nutrientNumber?: string;
  unitName?: string;
  value?: number;
};
type UsdaFood = {
  fdcId?: number;
  description?: string;
  brandOwner?: string;
  brandName?: string;
  gtinUpc?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  dataType?: string;
  foodNutrients?: UsdaNutrient[];
};

// FDC nutrient ids. Energy: 1008 (kcal); Foundation foods often only have Atwater energy (2047/2048).
const N = {
  kcal: [1008, 2048, 2047],
  protein: [1003],
  fat: [1004],
  carbs: [1005],
  fiber: [1079],
};

function usdaValue(nutrients: UsdaNutrient[], ids: number[]): number | null {
  for (const id of ids) {
    const hit = nutrients.find((x) => x.nutrientId === id);
    if (hit && typeof hit.value === "number") return hit.value;
  }
  return null;
}

export function parseUsdaFood(f: UsdaFood): FoodResult | null {
  const nutrients = f.foodNutrients ?? [];
  const kcal = usdaValue(nutrients, N.kcal);
  const protein = usdaValue(nutrients, N.protein);
  const carbs = usdaValue(nutrients, N.carbs);
  const fat = usdaValue(nutrients, N.fat);
  if (
    !f.description ||
    kcal === null ||
    protein === null ||
    carbs === null ||
    fat === null
  )
    return null;
  const fiber = usdaValue(nutrients, N.fiber);
  // Search results report nutrients per 100 g for all data types.
  const name = f.description.charAt(0) + f.description.slice(1).toLowerCase();
  return {
    source: "usda",
    externalId: f.fdcId ? String(f.fdcId) : null,
    name,
    brand: f.brandName || f.brandOwner || null,
    barcode: f.gtinUpc || null,
    kcal: Math.round(kcal),
    proteinG: round1(protein),
    carbsG: round1(carbs),
    fatG: round1(fat),
    fiberG: fiber === null ? null : round1(fiber),
    servingG:
      f.servingSize && f.servingSizeUnit?.toLowerCase() === "g"
        ? f.servingSize
        : null,
  };
}

export async function searchUsda(
  query: string,
  limit = 10,
): Promise<FoodResult[]> {
  const key = process.env.USDA_API_KEY || "DEMO_KEY";
  const url =
    `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(key)}` +
    `&query=${encodeURIComponent(query)}&pageSize=${limit}&dataType=Foundation,SR%20Legacy,Survey%20(FNDDS)`;
  const body = (await getJson(url)) as { foods?: UsdaFood[] };
  return (body.foods ?? [])
    .map(parseUsdaFood)
    .filter((r): r is FoodResult => r !== null);
}

/** Searches both databases in parallel. Failures become a note instead of an error. */
export async function searchExternal(
  query: string,
): Promise<{ results: FoodResult[]; errors: string[] }> {
  const settled = await Promise.allSettled([
    searchUsda(query, 8),
    searchOpenFoodFacts(query, 12),
  ]);
  const results: FoodResult[] = [];
  const errors: string[] = [];
  settled.forEach((s, i) => {
    if (s.status === "fulfilled") results.push(...s.value);
    else
      errors.push(
        `${i === 0 ? "USDA" : "Open Food Facts"} is unreachable right now`,
      );
  });
  return { results, errors };
}
