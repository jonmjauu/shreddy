import { describe, expect, it } from "vitest";
import { rulePlan, shoppingList, type PlanRequest } from "./mealprep";

const days = [
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-12",
  "2026-12-13",
];
const req: PlanRequest = {
  days,
  targets: { kcal: 2400, proteinG: 170, carbsG: 250, fatG: 70 },
  goal: "lose",
  pantry: [{ name: "Laks", grams: 300, expiresOn: "2026-12-08" }],
  recipes: [],
};

describe("rulePlan", () => {
  const plan = rulePlan(req);
  it("plans four meals for every day", () => {
    expect(plan).toHaveLength(7);
    for (const d of plan)
      expect(d.meals.map((m) => m.meal)).toEqual([
        "breakfast",
        "lunch",
        "dinner",
        "snack",
      ]);
  });
  it("lands near the calorie target", () => {
    for (const d of plan) {
      const kcal = d.meals.reduce((t, m) => t + m.kcal, 0);
      expect(kcal).toBeGreaterThan(2400 * 0.8);
      expect(kcal).toBeLessThan(2400 * 1.2);
    }
  });
  it("batch-cooks lunches and dinners", () => {
    const lunches = new Set(plan.map((d) => d.meals[1].title));
    const dinners = plan.map((d) => d.meals[2].title);
    expect(lunches.size).toBe(2);
    expect(dinners[0]).toBe(dinners[1]);
  });
  it("uses expiring pantry food early", () => {
    expect(plan[0].meals[2].title).toMatch(/Salmon/);
  });
  it("uses saved recipes", () => {
    const withRecipe = rulePlan({
      ...req,
      recipes: [
        {
          id: "r1",
          name: "Chili",
          servings: 4,
          items: [{ name: "Beef mince", grams: 500 }],
          perServing: { kcal: 600, proteinG: 45, carbsG: 50, fatG: 20 },
        },
      ],
    });
    expect(withRecipe[0].meals[1].recipeId).toBe("r1");
  });
});

describe("shoppingList", () => {
  it("sums ingredients and subtracts the pantry", () => {
    const list = shoppingList(
      [
        {
          ingredients: [
            { name: "Chicken breast", grams: 150 },
            { name: "Rice (cooked)", grams: 180 },
          ],
        },
        {
          ingredients: [
            { name: "chicken", grams: 150 },
            { name: "Salt", grams: 2 },
          ],
        },
      ],
      [
        { name: "Kylling", grams: 100 },
        { name: "salt", grams: null },
      ],
    );
    expect(list).toEqual([
      { name: "Chicken breast", grams: 200 },
      { name: "Rice (cooked)", grams: 180 },
    ]);
  });
});
