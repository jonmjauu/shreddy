"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { upsertFood } from "@/lib/data/food";
import { addDays, isDay, todayISO } from "@/lib/dates";
import type { FoodResult } from "@/lib/food/sources";
import { portion } from "@/lib/nutrition/totals";
import {
  newId,
  nowISO,
  num,
  oneOf,
  requireSession,
  str,
} from "@/lib/server-action";
import type { Food, Meal } from "@/lib/storage/types";

const MEAL_IDS = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
] as const satisfies readonly Meal[];

function dayFrom(formData: FormData) {
  const day = str(formData, "day") ?? todayISO();
  if (!isDay(day)) throw new Error("Invalid day");
  return day;
}

function parseResult(raw: string | null): FoodResult {
  if (!raw) throw new Error("Missing food");
  const r = JSON.parse(raw) as FoodResult;
  const nums = [r.kcal, r.proteinG, r.carbsG, r.fatG];
  if (
    !["off", "usda"].includes(r.source) ||
    typeof r.name !== "string" ||
    nums.some((n) => typeof n !== "number" || n < 0 || n > 1000)
  ) {
    throw new Error("Invalid food data");
  }
  return r;
}

async function addLog(food: Food, day: string, meal: Meal, grams: number) {
  await getStore().put("foodLogs", {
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

/** Logs a food: either one saved locally (foodId) or a search result from an external database (food JSON). */
export async function logFood(formData: FormData) {
  await requireSession();
  const day = dayFrom(formData);
  const meal = oneOf(formData, "meal", MEAL_IDS) ?? "snack";
  const grams = num(formData, "grams", { min: 1, max: 5000 });
  if (!grams) throw new Error("Enter an amount in grams");

  const foodId = str(formData, "foodId");
  const food = foodId
    ? await getStore().get("foods", foodId)
    : await upsertFood(parseResult(str(formData, "food")), newId, nowISO());
  if (!food) throw new Error("Food not found");

  await addLog(food, day, meal, grams);
  revalidatePath("/", "layout");
  redirect(`/food?day=${day}`);
}

export type CustomFoodState = { error?: string };

export async function createCustomFood(
  _prev: CustomFoodState,
  formData: FormData,
): Promise<CustomFoodState> {
  await requireSession();
  let day: string;
  try {
    day = dayFrom(formData);
    const name = str(formData, "name");
    const kcal = num(formData, "kcal", { min: 0, max: 900 });
    const proteinG = num(formData, "proteinG", { min: 0, max: 100 });
    const carbsG = num(formData, "carbsG", { min: 0, max: 100 });
    const fatG = num(formData, "fatG", { min: 0, max: 100 });
    if (
      !name ||
      kcal === null ||
      proteinG === null ||
      carbsG === null ||
      fatG === null
    ) {
      return {
        error: "Name, calories and all three macros are required (per 100 g).",
      };
    }
    const food = await getStore().put("foods", {
      id: newId(),
      source: "custom",
      externalId: null,
      name,
      brand: str(formData, "brand"),
      barcode: str(formData, "barcode"),
      kcal,
      proteinG,
      carbsG,
      fatG,
      fiberG: num(formData, "fiberG", { min: 0, max: 100 }),
      createdAt: nowISO(),
    });
    const grams = num(formData, "grams", { min: 1, max: 5000 });
    if (grams)
      await addLog(
        food,
        day,
        oneOf(formData, "meal", MEAL_IDS) ?? "snack",
        grams,
      );
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save" };
  }
  revalidatePath("/", "layout");
  redirect(`/food?day=${day}`);
}

export async function deleteFoodLog(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (id) await getStore().remove("foodLogs", id);
  revalidatePath("/", "layout");
}

/** Copies every entry from the previous day into `day`. */
export async function copyPreviousDay(formData: FormData) {
  await requireSession();
  const day = dayFrom(formData);
  const store = getStore();
  const source = await store.list("foodLogs", { loggedOn: addDays(day, -1) });
  for (const l of source) {
    await store.put("foodLogs", {
      ...l,
      id: newId(),
      loggedOn: day,
      createdAt: nowISO(),
    });
  }
  revalidatePath("/", "layout");
}

export type EstimatedItem = {
  name: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

/** Logs items from a photo estimate (after the user reviewed them) as separate entries. */
export async function logEstimatedItems(input: {
  day: string;
  meal: Meal;
  items: EstimatedItem[];
}) {
  await requireSession();
  if (!isDay(input.day) || !MEAL_IDS.includes(input.meal))
    throw new Error("Invalid day or meal");
  const store = getStore();
  for (const i of input.items.slice(0, 20)) {
    const vals = [i.grams, i.kcal, i.proteinG, i.carbsG, i.fatG];
    if (
      typeof i.name !== "string" ||
      !i.name.trim() ||
      vals.some((v) => typeof v !== "number" || v < 0 || v > 5000)
    )
      continue;
    await store.put("foodLogs", {
      id: newId(),
      foodId: null,
      loggedOn: input.day,
      meal: input.meal,
      grams: Math.round(i.grams),
      foodName: `${i.name.trim().slice(0, 200)} (photo estimate)`,
      kcal: Math.round(i.kcal),
      proteinG: Math.round(i.proteinG),
      carbsG: Math.round(i.carbsG),
      fatG: Math.round(i.fatG),
      createdAt: nowISO(),
    });
  }
  revalidatePath("/", "layout");
}
