"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { isDay, todayISO } from "@/lib/dates";
import {
  newId,
  nowISO,
  num,
  oneOf,
  requireSession,
  str,
} from "@/lib/server-action";
import type { Meal } from "@/lib/storage/types";

export type AddState = { error?: string; added?: { name: string; at: number } };

export async function addPantryItem(
  _prev: AddState,
  formData: FormData,
): Promise<AddState> {
  await requireSession();
  try {
    const name = str(formData, "name");
    if (!name) return { error: "What do you have?" };
    const expiresOn = str(formData, "expiresOn");
    if (expiresOn && !isDay(expiresOn)) return { error: "Invalid date" };
    await getStore().put("pantryItems", {
      id: newId(),
      name: name.slice(0, 255),
      grams: num(formData, "grams", { min: 1, max: 100000 }),
      foodId: null,
      expiresOn,
      addedAt: nowISO(),
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save" };
  }
  revalidatePath("/pantry");
  revalidatePath("/");
  return { added: { name: str(formData, "name")!, at: Date.now() } };
}

export async function removePantryItem(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (id) await getStore().remove("pantryItems", id);
  revalidatePath("/pantry");
  revalidatePath("/");
}

type IdeaMeal = {
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: { name: string; grams: number; fromPantry: boolean }[];
};

/**
 * Logs a suggested meal to today's food log (as one entry with the meal's macros) and,
 * if asked, uses up the pantry ingredients it took.
 */
export async function logIdeaMeal(input: {
  meal: IdeaMeal;
  mealType: Meal;
  usePantry: boolean;
}) {
  await requireSession();
  const m = input.meal;
  const nums = [m.kcal, m.proteinG, m.carbsG, m.fatG];
  if (
    typeof m.name !== "string" ||
    nums.some((n) => typeof n !== "number" || n < 0 || n > 5000)
  )
    throw new Error("Invalid meal");
  const mealType =
    oneOf(toForm({ meal: input.mealType }), "meal", [
      "breakfast",
      "lunch",
      "dinner",
      "snack",
    ] as const) ?? "dinner";
  const store = getStore();
  const grams =
    m.ingredients.reduce((t, i) => t + Math.max(0, Number(i.grams) || 0), 0) ||
    100;

  await store.put("foodLogs", {
    id: newId(),
    foodId: null,
    loggedOn: todayISO(),
    meal: mealType,
    grams: Math.round(grams),
    foodName: m.name.slice(0, 255),
    kcal: Math.round(m.kcal),
    proteinG: Math.round(m.proteinG),
    carbsG: Math.round(m.carbsG),
    fatG: Math.round(m.fatG),
    createdAt: nowISO(),
  });

  if (input.usePantry) {
    const pantry = await store.list("pantryItems");
    for (const ing of m.ingredients.filter((i) => i.fromPantry)) {
      const item = pantry.find(
        (p) =>
          p.name.toLowerCase().includes(ing.name.toLowerCase().split(" ")[0]) ||
          ing.name.toLowerCase().includes(p.name.toLowerCase()),
      );
      if (!item) continue;
      const left = item.grams === null ? 0 : item.grams - ing.grams;
      if (left > 0)
        await store.put("pantryItems", { ...item, grams: Math.round(left) });
      else await store.remove("pantryItems", item.id);
    }
  }
  revalidatePath("/", "layout");
}

function toForm(o: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
}
