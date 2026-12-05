import "server-only";
import { getStore } from "@/lib/storage";
import type { MealPlanEntry, ShoppingItem } from "@/lib/storage/types";

const MEAL_RANK = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 } as const;

export async function getPlanEntries(
  from: string,
  to: string,
): Promise<MealPlanEntry[]> {
  return (await getStore().list("mealPlanEntries"))
    .filter((e) => e.planDay >= from && e.planDay <= to)
    .sort(
      (a, b) =>
        a.planDay.localeCompare(b.planDay) ||
        MEAL_RANK[a.meal] - MEAL_RANK[b.meal],
    );
}

export async function getShoppingList(): Promise<ShoppingItem[]> {
  return (await getStore().list("shoppingItems")).sort(
    (a, b) =>
      Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name),
  );
}
