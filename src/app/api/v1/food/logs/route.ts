import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/auth";
import { api, body, preflight, query } from "@/lib/api/handler";
import { getFoodLogs } from "@/lib/data/food";
import { isDay, todayISO } from "@/lib/dates";
import { logFoodEntry, MEAL_IDS } from "@/lib/services/food";
import type { Meal } from "@/lib/storage/types";

export const GET = api(async (request) => {
  const day = query(request).get("day") ?? todayISO();
  if (!isDay(day)) throw new ApiError(400, "Invalid day");
  return { day, logs: await getFoodLogs(day) };
});

/** POST { foodId } or { food } (a search hit), plus { grams, meal, day? }. */
export const POST = api(async (request) => {
  const b = await body<{
    foodId?: unknown;
    food?: unknown;
    grams?: unknown;
    meal?: unknown;
    day?: unknown;
  }>(request);
  const day = typeof b.day === "string" ? b.day : todayISO();
  const grams = Number(b.grams);
  if (!isDay(day)) throw new ApiError(400, "Invalid day");
  if (!(grams >= 1 && grams <= 5000))
    throw new ApiError(400, "Grams must be 1–5000");
  const meal = MEAL_IDS.includes(b.meal as Meal) ? (b.meal as Meal) : "snack";
  const log = await logFoodEntry({
    foodId: typeof b.foodId === "string" ? b.foodId : null,
    food: b.food,
    day,
    meal,
    grams,
  });
  revalidatePath("/", "layout");
  return { log };
});
export const OPTIONS = preflight;
