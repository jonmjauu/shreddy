import "server-only";
import { getStore } from "@/lib/storage";
import type { Recipe, RecipeItem } from "@/lib/storage/types";
import { identify } from "@/lib/pantry/knowledge";
import { sum, type Macros } from "@/lib/nutrition/totals";

export type RecipeWithItems = Recipe & {
  items: RecipeItem[];
  total: Macros;
  perServing: Macros;
};

export async function getRecipes(): Promise<RecipeWithItems[]> {
  const store = getStore();
  const [recipes, items] = await Promise.all([
    store.list("recipes"),
    store.list("recipeItems"),
  ]);
  return recipes
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((r) => {
      const mine = items
        .filter((i) => i.recipeId === r.id)
        .sort((a, b) => a.position - b.position);
      const total = sum(mine);
      const f = 1 / (r.servings || 1);
      return {
        ...r,
        items: mine,
        total,
        perServing: {
          kcal: total.kcal * f,
          proteinG: total.proteinG * f,
          carbsG: total.carbsG * f,
          fatG: total.fatG * f,
        },
      };
    });
}

export type Estimate = Macros & { foodId: string | null; known: boolean };

/**
 * Nutrition for `grams` of a free-text ingredient: a saved food with that name first, then the
 * built-in food list. Unknown ingredients come back as zeros with known=false.
 */
export async function estimateIngredient(
  name: string,
  grams: number,
): Promise<Estimate> {
  const q = name.trim().toLowerCase();
  const foods = await getStore().list("foods");
  const saved =
    foods.find((f) => f.name.toLowerCase() === q) ??
    foods.find((f) => f.name.toLowerCase().startsWith(q));
  const f = grams / 100;
  if (saved)
    return {
      foodId: saved.id,
      known: true,
      kcal: saved.kcal * f,
      proteinG: saved.proteinG * f,
      carbsG: saved.carbsG * f,
      fatG: saved.fatG * f,
    };
  const k = identify(name);
  if (k)
    return {
      foodId: null,
      known: true,
      kcal: k.per100.kcal * f,
      proteinG: k.per100.proteinG * f,
      carbsG: k.per100.carbsG * f,
      fatG: k.per100.fatG * f,
    };
  return {
    foodId: null,
    known: false,
    kcal: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
  };
}
