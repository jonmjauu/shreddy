import "server-only";
import { getStore } from "@/lib/storage";
import { upsertFood } from "@/lib/data/food";
import { lookupBarcode, type FoodResult } from "@/lib/food/sources";
import { portion } from "@/lib/nutrition/totals";
import { newId, nowISO } from "@/lib/server-action";
import type { Food, FoodLog, Meal } from "@/lib/storage/types";

export const MEAL_IDS = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
] as const satisfies readonly Meal[];

/** Checks a food search result sent back by a client before saving it. */
export function validateFoodResult(raw: unknown): FoodResult {
  const r = raw as FoodResult | null;
  const nums = [r?.kcal, r?.proteinG, r?.carbsG, r?.fatG];
  if (
    !r ||
    !["off", "usda"].includes(r.source) ||
    typeof r.name !== "string" ||
    !r.name ||
    nums.some((n) => typeof n !== "number" || n < 0 || n > 1000)
  )
    throw new Error("Invalid food data");
  return {
    source: r.source,
    externalId: typeof r.externalId === "string" ? r.externalId : null,
    name: r.name.slice(0, 255),
    brand: typeof r.brand === "string" ? r.brand.slice(0, 255) : null,
    barcode: typeof r.barcode === "string" ? r.barcode.slice(0, 32) : null,
    kcal: r.kcal,
    proteinG: r.proteinG,
    carbsG: r.carbsG,
    fatG: r.fatG,
    fiberG: typeof r.fiberG === "number" ? r.fiberG : null,
    servingG: typeof r.servingG === "number" ? r.servingG : null,
  };
}

export async function addFoodLog(
  food: Food,
  day: string,
  meal: Meal,
  grams: number,
): Promise<FoodLog> {
  return getStore().put("foodLogs", {
    id: newId(),
    foodId: food.id,
    loggedOn: day,
    meal,
    grams,
    foodName: food.brand ? `${food.name} (${food.brand})` : food.name,
    ...portion(food, grams),
    createdAt: nowISO(),
  });
}

/** Logs a saved food (foodId) or an external search result (food). */
export async function logFoodEntry(input: {
  foodId?: string | null;
  food?: unknown;
  day: string;
  meal: Meal;
  grams: number;
}): Promise<FoodLog> {
  const food = input.foodId
    ? await getStore().get("foods", input.foodId)
    : await upsertFood(validateFoodResult(input.food), newId, nowISO());
  if (!food) throw new Error("Food not found");
  return addFoodLog(food, input.day, input.meal, input.grams);
}

/** A barcode: a saved food with that code first, then Open Food Facts. */
export async function findByBarcode(
  code: string,
): Promise<(FoodResult & { localId: string | null }) | null> {
  const local = (await getStore().list("foods", { barcode: code }))[0];
  if (local) return { ...local, servingG: null, localId: local.id };
  const hit = await lookupBarcode(code).catch(() => null);
  return hit ? { ...hit, localId: null } : null;
}
