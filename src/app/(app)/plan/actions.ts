"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { addDays, isDay, todayISO } from "@/lib/dates";
import { estimateIngredient, getRecipes } from "@/lib/data/recipes";
import { getPlanEntries } from "@/lib/data/plan";
import { getPantry } from "@/lib/data/pantry";
import { getActiveGoal } from "@/lib/data/profile";
import { generatePlan, shoppingList } from "@/lib/plan/mealprep";
import {
  newId,
  nowISO,
  num,
  oneOf,
  requireSession,
  str,
} from "@/lib/server-action";
import type { Meal } from "@/lib/storage/types";

const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;

export type RecipeState = { error?: string };

export async function createRecipe(
  _prev: RecipeState,
  formData: FormData,
): Promise<RecipeState> {
  await requireSession();
  const name = str(formData, "name");
  if (!name) return { error: "Give the recipe a name." };
  const servings = num(formData, "servings", { min: 0.5, max: 50 }) ?? 1;
  const names = formData.getAll("itemName").map((v) => String(v).trim());
  const grams = formData.getAll("itemGrams").map((v) => Number(v));
  const rows = names
    .map((n, i) => ({ name: n, grams: grams[i] }))
    .filter((r) => r.name && r.grams > 0 && r.grams < 20000);
  if (rows.length === 0)
    return { error: "Add at least one ingredient with grams." };

  const store = getStore();
  const recipe = await store.put("recipes", {
    id: newId(),
    name: name.slice(0, 255),
    servings,
    steps: str(formData, "steps"),
    createdAt: nowISO(),
  });
  for (const [i, r] of rows.entries()) {
    const e = await estimateIngredient(r.name, r.grams);
    await store.put("recipeItems", {
      id: newId(),
      recipeId: recipe.id,
      foodId: e.foodId,
      name: r.name.slice(0, 255),
      grams: r.grams,
      kcal: Math.round(e.kcal),
      proteinG: Math.round(e.proteinG * 10) / 10,
      carbsG: Math.round(e.carbsG * 10) / 10,
      fatG: Math.round(e.fatG * 10) / 10,
      position: i,
    });
  }
  revalidatePath("/plan", "layout");
  redirect("/plan/recipes");
}

/** Saves a suggested meal (pantry ideas) as a one-serving recipe; macros split by weight. */
export async function saveIdeaAsRecipe(input: {
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  steps: string;
  ingredients: { name: string; grams: number }[];
}) {
  await requireSession();
  const nums = [input.kcal, input.proteinG, input.carbsG, input.fatG];
  if (
    typeof input.name !== "string" ||
    !input.name ||
    nums.some((n) => typeof n !== "number" || n < 0 || n > 5000) ||
    !Array.isArray(input.ingredients)
  )
    throw new Error("Invalid recipe");
  const store = getStore();
  const recipe = await store.put("recipes", {
    id: newId(),
    name: input.name.slice(0, 255),
    servings: 1,
    steps: typeof input.steps === "string" && input.steps ? input.steps : null,
    createdAt: nowISO(),
  });
  const items = input.ingredients
    .map((i) => ({
      name: String(i.name).slice(0, 255),
      grams: Math.max(0, Number(i.grams) || 0),
    }))
    .filter((i) => i.name);
  const total = items.reduce((t, i) => t + i.grams, 0) || 1;
  for (const [i, it] of items.entries()) {
    const f = (it.grams || total / items.length) / total;
    await store.put("recipeItems", {
      id: newId(),
      recipeId: recipe.id,
      foodId: null,
      name: it.name,
      grams: it.grams,
      kcal: Math.round(input.kcal * f),
      proteinG: Math.round(input.proteinG * f * 10) / 10,
      carbsG: Math.round(input.carbsG * f * 10) / 10,
      fatG: Math.round(input.fatG * f * 10) / 10,
      position: i,
    });
  }
  revalidatePath("/plan", "layout");
  return { id: recipe.id };
}

export async function deleteRecipe(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (!id) return;
  const store = getStore();
  for (const i of await store.list("recipeItems", { recipeId: id }))
    await store.remove("recipeItems", i.id);
  await store.remove("recipes", id);
  revalidatePath("/plan", "layout");
}

export async function logRecipe(formData: FormData) {
  await requireSession();
  const recipe = (await getRecipes()).find((r) => r.id === str(formData, "id"));
  if (!recipe) throw new Error("Recipe not found");
  const servings = num(formData, "servings", { min: 0.25, max: 20 }) ?? 1;
  const meal = oneOf(formData, "meal", MEALS) ?? "dinner";
  const gramsTotal = recipe.items.reduce((t, i) => t + i.grams, 0);
  await getStore().put("foodLogs", {
    id: newId(),
    foodId: null,
    loggedOn: todayISO(),
    meal,
    grams: Math.round((gramsTotal / recipe.servings) * servings),
    foodName:
      `${recipe.name} (${servings} serving${servings === 1 ? "" : "s"})`.slice(
        0,
        255,
      ),
    kcal: Math.round(recipe.perServing.kcal * servings),
    proteinG: Math.round(recipe.perServing.proteinG * servings),
    carbsG: Math.round(recipe.perServing.carbsG * servings),
    fatG: Math.round(recipe.perServing.fatG * servings),
    createdAt: nowISO(),
  });
  revalidatePath("/", "layout");
}

export type PlanState = {
  error?: string;
  note?: string | null;
  source?: string;
};

/** Builds a 7-day meal prep plan starting on `start`, replacing what was planned for those days. */
export async function generateMealPlan(
  _prev: PlanState,
  formData: FormData,
): Promise<PlanState> {
  await requireSession();
  const start = str(formData, "start") ?? todayISO();
  if (!isDay(start)) return { error: "Invalid start day" };
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const [goal, pantry, recipes, existing] = await Promise.all([
    getActiveGoal(start),
    getPantry(),
    getRecipes(),
    getPlanEntries(days[0], days[6]),
  ]);
  const plan = await generatePlan(
    {
      days,
      targets: goal
        ? {
            kcal: goal.kcalTarget,
            proteinG: goal.proteinG,
            carbsG: goal.carbsG,
            fatG: goal.fatG,
          }
        : null,
      goal: goal?.type ?? null,
      pantry: pantry.map((p) => ({
        name: p.name,
        grams: p.grams,
        expiresOn: p.expiresOn,
      })),
      recipes: recipes.map((r) => ({
        id: r.id,
        name: r.name,
        servings: r.servings,
        items: r.items.map((i) => ({ name: i.name, grams: i.grams })),
        perServing: r.perServing,
      })),
    },
    { useAi: formData.get("useAi") !== "off" },
  );
  const store = getStore();
  for (const e of existing) await store.remove("mealPlanEntries", e.id);
  for (const d of plan.days)
    for (const m of d.meals)
      await store.put("mealPlanEntries", {
        id: newId(),
        planDay: d.day,
        meal: m.meal,
        title: m.title,
        recipeId: m.recipeId,
        ingredients: m.ingredients,
        kcal: m.kcal,
        proteinG: m.proteinG,
        carbsG: m.carbsG,
        fatG: m.fatG,
        createdAt: nowISO(),
      });
  await rebuildShopping(days[0], days[6]);
  revalidatePath("/plan", "layout");
  return { note: plan.note, source: plan.source };
}

/** Replaces the generated (unticked) part of the shopping list with what the plan still needs. */
async function rebuildShopping(from: string, to: string) {
  const store = getStore();
  const [entries, pantry, current] = await Promise.all([
    getPlanEntries(from, to),
    getPantry(),
    store.list("shoppingItems"),
  ]);
  for (const s of current.filter((s) => s.source === "plan" && !s.checked))
    await store.remove("shoppingItems", s.id);
  for (const item of shoppingList(entries, pantry))
    await store.put("shoppingItems", {
      id: newId(),
      name: item.name,
      grams: item.grams,
      checked: false,
      source: "plan",
      createdAt: nowISO(),
    });
}

export async function rebuildShoppingList() {
  await requireSession();
  const today = todayISO();
  await rebuildShopping(today, addDays(today, 13));
  revalidatePath("/plan", "layout");
}

export async function logPlanEntry(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  const e = id ? await getStore().get("mealPlanEntries", id) : null;
  if (!e) throw new Error("Not found");
  await getStore().put("foodLogs", {
    id: newId(),
    foodId: null,
    loggedOn: todayISO(),
    meal: e.meal as Meal,
    grams: Math.round(e.ingredients.reduce((t, i) => t + i.grams, 0)) || 100,
    foodName: e.title,
    kcal: e.kcal,
    proteinG: e.proteinG,
    carbsG: e.carbsG,
    fatG: e.fatG,
    createdAt: nowISO(),
  });
  revalidatePath("/", "layout");
}

export async function deletePlanEntry(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (id) await getStore().remove("mealPlanEntries", id);
  revalidatePath("/plan", "layout");
}

export async function addShoppingItem(formData: FormData) {
  await requireSession();
  const name = str(formData, "name");
  if (!name) return;
  await getStore().put("shoppingItems", {
    id: newId(),
    name: name.slice(0, 255),
    grams: num(formData, "grams", { min: 1, max: 100000 }),
    checked: false,
    source: "manual",
    createdAt: nowISO(),
  });
  revalidatePath("/plan/shopping");
}

export async function toggleShoppingItem(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  const item = id ? await getStore().get("shoppingItems", id) : null;
  if (item)
    await getStore().put("shoppingItems", { ...item, checked: !item.checked });
  revalidatePath("/plan/shopping");
}

/** Ticked items are bought: move them into the pantry and off the list. */
export async function moveCheckedToPantry() {
  await requireSession();
  const store = getStore();
  for (const s of await store.list("shoppingItems", { checked: true })) {
    await store.put("pantryItems", {
      id: newId(),
      name: s.name,
      grams: s.grams,
      foodId: null,
      expiresOn: null,
      addedAt: nowISO(),
    });
    await store.remove("shoppingItems", s.id);
  }
  revalidatePath("/", "layout");
}

export async function clearChecked() {
  await requireSession();
  const store = getStore();
  for (const s of await store.list("shoppingItems", { checked: true }))
    await store.remove("shoppingItems", s.id);
  revalidatePath("/plan/shopping");
}
