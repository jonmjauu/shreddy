/**
 * Weekly meal prep plan from targets, pantry and saved recipes, plus the shopping list it needs.
 * AI (OpenRouter) when configured, otherwise a rules engine that batch-cooks: each lunch is
 * cooked once for 3–4 days, each dinner once for 2 days, and portions are scaled to targets.
 */
import {
  completeJson,
  DEFAULT_TEXT_MODEL,
  isAiConfigured,
} from "@/lib/ai/openrouter";
import { byKey, identify, type KnownFood } from "@/lib/pantry/knowledge";
import type { Macros } from "@/lib/nutrition/totals";
import type { Meal, PlannedIngredient } from "@/lib/storage/types";

export type PlanMeal = {
  meal: Meal;
  title: string;
  recipeId: string | null;
  ingredients: PlannedIngredient[];
} & Macros;

export type PlanDay = { day: string; meals: PlanMeal[] };

export type PlanRecipe = {
  id: string;
  name: string;
  servings: number;
  items: PlannedIngredient[];
  perServing: Macros;
};

export type PlanRequest = {
  days: string[];
  targets: Macros | null;
  goal: "lose" | "maintain" | "gain" | null;
  pantry: { name: string; grams: number | null; expiresOn: string | null }[];
  recipes: PlanRecipe[];
};

export type PlanResult = {
  source: "ai" | "rules";
  days: PlanDay[];
  note: string | null;
};

export const MEAL_SHARE: Record<Meal, number> = {
  breakfast: 0.25,
  lunch: 0.3,
  dinner: 0.35,
  snack: 0.1,
};
const MEAL_ORDER: Meal[] = ["breakfast", "lunch", "dinner", "snack"];

type Template = { title: string; parts: [key: string, grams: number][] };

const TEMPLATES: Record<Meal, Template[]> = {
  breakfast: [
    {
      title: "Oats with Greek yogurt and berries",
      parts: [
        ["oats", 60],
        ["greek-yogurt", 200],
        ["berries", 100],
      ],
    },
    {
      title: "Eggs on toast with tomatoes",
      parts: [
        ["eggs", 150],
        ["bread", 80],
        ["tomato", 100],
      ],
    },
    {
      title: "Yogurt bowl with banana and oats",
      parts: [
        ["greek-yogurt", 250],
        ["banana", 120],
        ["oats", 30],
      ],
    },
  ],
  lunch: [
    {
      title: "Chicken, rice and broccoli",
      parts: [
        ["chicken", 150],
        ["rice", 180],
        ["broccoli", 150],
      ],
    },
    {
      title: "Beef mince pasta with tomatoes",
      parts: [
        ["mince", 130],
        ["pasta", 180],
        ["tomato", 150],
      ],
    },
    {
      title: "Tofu and pepper rice bowl",
      parts: [
        ["tofu", 200],
        ["rice", 180],
        ["peppers", 150],
      ],
    },
    {
      title: "Tuna, potato and salad",
      parts: [
        ["tuna", 120],
        ["potato", 250],
        ["salad", 100],
      ],
    },
  ],
  dinner: [
    {
      title: "Salmon with potatoes and asparagus",
      parts: [
        ["salmon", 150],
        ["potato", 250],
        ["asparagus", 150],
      ],
    },
    {
      title: "Steak with sweet potato and salad",
      parts: [
        ["steak", 180],
        ["sweet-potato", 250],
        ["salad", 100],
      ],
    },
    {
      title: "Chicken with sweet potato and peppers",
      parts: [
        ["chicken", 170],
        ["sweet-potato", 250],
        ["peppers", 150],
      ],
    },
    {
      title: "Shrimp and pepper rice",
      parts: [
        ["shrimp", 180],
        ["rice", 200],
        ["peppers", 150],
      ],
    },
    {
      title: "Cod with potatoes and broccoli",
      parts: [
        ["cod", 200],
        ["potato", 250],
        ["broccoli", 150],
      ],
    },
    {
      title: "Pork with potatoes and mushrooms",
      parts: [
        ["pork", 160],
        ["potato", 250],
        ["mushrooms", 150],
      ],
    },
  ],
  snack: [
    {
      title: "Cottage cheese with berries",
      parts: [
        ["cottage", 200],
        ["berries", 100],
      ],
    },
    {
      title: "Greek yogurt and banana",
      parts: [
        ["greek-yogurt", 170],
        ["banana", 100],
      ],
    },
  ],
};

const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

function macrosOf(parts: [KnownFood, number][]): Macros {
  return parts.reduce(
    (t, [f, g]) => ({
      kcal: t.kcal + (f.per100.kcal * g) / 100,
      proteinG: t.proteinG + (f.per100.proteinG * g) / 100,
      carbsG: t.carbsG + (f.per100.carbsG * g) / 100,
      fatG: t.fatG + (f.per100.fatG * g) / 100,
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
}

const roundMacros = (m: Macros): Macros => ({
  kcal: Math.round(m.kcal),
  proteinG: Math.round(m.proteinG),
  carbsG: Math.round(m.carbsG),
  fatG: Math.round(m.fatG),
});

/** A template scaled so its calories land near `targetKcal`. */
function fromTemplate(t: Template, meal: Meal, targetKcal: number): PlanMeal {
  const foods = t.parts
    .map(([k, g]) => [byKey(k), g] as const)
    .filter((x): x is readonly [KnownFood, number] => !!x[0]);
  const base = macrosOf(foods.map(([f, g]) => [f, g]));
  const scale = Math.min(1.8, Math.max(0.6, targetKcal / (base.kcal || 1)));
  const parts = foods.map(
    ([f, g]) => [f, round5(g * scale)] as [KnownFood, number],
  );
  return {
    meal,
    title: t.title,
    recipeId: null,
    ingredients: parts.map(([f, g]) => ({ name: f.name, grams: g })),
    ...roundMacros(macrosOf(parts)),
  };
}

function fromRecipe(r: PlanRecipe, meal: Meal, targetKcal: number): PlanMeal {
  const servings = Math.min(
    3,
    Math.max(0.5, Math.round((targetKcal / (r.perServing.kcal || 1)) * 2) / 2),
  );
  const f = servings / r.servings;
  return {
    meal,
    title: `${r.name}${servings === 1 ? "" : ` (${servings} servings)`}`,
    recipeId: r.id,
    ingredients: r.items.map((i) => ({
      name: i.name,
      grams: round5(i.grams * f),
    })),
    ...roundMacros({
      kcal: r.perServing.kcal * servings,
      proteinG: r.perServing.proteinG * servings,
      carbsG: r.perServing.carbsG * servings,
      fatG: r.perServing.fatG * servings,
    }),
  };
}

/** Pantry match score: items you have count, and items expiring sooner count more. */
function pantryScore(t: Template, req: PlanRequest): number {
  let score = 0;
  for (const p of req.pantry) {
    const key = identify(p.name)?.key;
    if (!key || !t.parts.some(([k]) => k === key)) continue;
    score += 1;
    if (p.expiresOn && p.expiresOn <= (req.days[2] ?? req.days[0])) score += 2;
  }
  return score;
}

export function rulePlan(req: PlanRequest): PlanDay[] {
  const kcal = req.targets?.kcal ?? 2000;
  const target = (meal: Meal) => kcal * MEAL_SHARE[meal];
  const byPantry = (meal: Meal) =>
    TEMPLATES[meal]
      .map((t, i) => ({ t, i, s: pantryScore(t, req) }))
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((x) => x.t);

  // Batch cooking: lunches in blocks of 3–4 days, dinners in blocks of 2.
  const lunchBlocks = Math.ceil(req.days.length / 4);
  const lunchChoices: (Template | PlanRecipe)[] = [
    ...req.recipes.slice(0, 1),
    ...byPantry("lunch"),
  ];
  const dinnerChoices: (Template | PlanRecipe)[] = [
    ...byPantry("dinner").slice(0, 1),
    ...req.recipes.slice(1),
    ...byPantry("dinner").slice(1),
  ];
  const build = (choice: Template | PlanRecipe, meal: Meal) =>
    "parts" in choice
      ? fromTemplate(choice, meal, target(meal))
      : fromRecipe(choice, meal, target(meal));

  return req.days.map((day, i) => {
    const lunchBlock = Math.floor((i * lunchBlocks) / req.days.length);
    const meals: PlanMeal[] = [
      fromTemplate(
        byPantry("breakfast")[i % 2],
        "breakfast",
        target("breakfast"),
      ),
      build(lunchChoices[lunchBlock % lunchChoices.length], "lunch"),
      build(dinnerChoices[Math.floor(i / 2) % dinnerChoices.length], "dinner"),
      fromTemplate(byPantry("snack")[i % 2], "snack", target("snack")),
    ];
    return { day, meals };
  });
}

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["days"],
  properties: {
    days: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "meals"],
        properties: {
          day: { type: "string" },
          meals: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: [
                "meal",
                "title",
                "ingredients",
                "kcal",
                "proteinG",
                "carbsG",
                "fatG",
              ],
              properties: {
                meal: {
                  type: "string",
                  enum: ["breakfast", "lunch", "dinner", "snack"],
                },
                title: { type: "string" },
                ingredients: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["name", "grams"],
                    properties: {
                      name: { type: "string" },
                      grams: { type: "number" },
                    },
                  },
                },
                kcal: { type: "number" },
                proteinG: { type: "number" },
                carbsG: { type: "number" },
                fatG: { type: "number" },
              },
            },
          },
        },
      },
    },
  },
} as const;

async function aiPlan(req: PlanRequest): Promise<PlanDay[]> {
  const t = req.targets;
  const pantry = req.pantry
    .map(
      (p) =>
        `- ${p.name}${p.grams ? `, ${p.grams} g` : ""}${p.expiresOn ? `, expires ${p.expiresOn}` : ""}`,
    )
    .join("\n");
  const recipes = req.recipes
    .map(
      (r) =>
        `- ${r.name}: ${Math.round(r.perServing.kcal)} kcal, ${Math.round(r.perServing.proteinG)} g protein per serving`,
    )
    .join("\n");
  const out = await completeJson<{ days: PlanDay[] }>({
    model: process.env.OPENROUTER_MODEL || DEFAULT_TEXT_MODEL,
    schemaName: "meal_prep_plan",
    schema: PLAN_SCHEMA as unknown as Record<string, unknown>,
    messages: [
      {
        role: "system",
        content:
          "You plan practical weekly meal prep. Metric units, realistic grams, realistic macros per portion. Batch-cook: repeat each lunch for 3-4 days and each dinner for 2 days. Use pantry items first, those expiring soonest earliest. Use saved recipes where they fit (use their exact names). Breakfast, lunch, dinner and one snack per day.",
      },
      {
        role: "user",
        content: `Days: ${req.days.join(", ")}.\nGoal: ${req.goal ?? "not set"}. Daily target: ${t ? `${t.kcal} kcal, ${t.proteinG} g protein, ${t.carbsG} g carbs, ${t.fatG} g fat` : "about 2000 kcal"}.\nPantry:\n${pantry || "(empty)"}\nSaved recipes:\n${recipes || "(none)"}`,
      },
    ],
  });
  const recipeByName = new Map(
    req.recipes.map((r) => [r.name.toLowerCase(), r.id]),
  );
  return req.days.map((day, i) => {
    const d = out.days?.find((x) => x.day === day) ?? out.days?.[i];
    return {
      day,
      meals: (d?.meals ?? [])
        .filter((m) => MEAL_ORDER.includes(m.meal))
        .map((m) => ({
          meal: m.meal,
          title: String(m.title).slice(0, 255),
          recipeId: recipeByName.get(String(m.title).toLowerCase()) ?? null,
          ingredients: (m.ingredients ?? []).map((x) => ({
            name: String(x.name).slice(0, 255),
            grams: Math.max(0, Math.round(Number(x.grams) || 0)),
          })),
          ...roundMacros(m),
        })),
    };
  });
}

export async function generatePlan(
  req: PlanRequest,
  opts: { useAi?: boolean } = {},
): Promise<PlanResult> {
  if ((opts.useAi ?? true) && isAiConfigured()) {
    try {
      const days = await aiPlan(req);
      if (days.every((d) => d.meals.length > 0))
        return { source: "ai", days, note: null };
      throw new Error("incomplete plan");
    } catch (e) {
      return {
        source: "rules",
        days: rulePlan(req),
        note: `AI unavailable (${e instanceof Error ? e.message : "error"}); built a plan with the built-in rules.`,
      };
    }
  }
  return { source: "rules", days: rulePlan(req), note: null };
}

const keyOf = (name: string) =>
  identify(name)?.key ?? name.trim().toLowerCase();

/**
 * Everything the plan needs, summed by ingredient, minus what the pantry already holds.
 * Pantry items without a quantity count as "enough".
 */
export function shoppingList(
  planned: { ingredients: PlannedIngredient[] }[],
  pantry: { name: string; grams: number | null }[],
): PlannedIngredient[] {
  const need = new Map<string, { name: string; grams: number }>();
  for (const entry of planned)
    for (const ing of entry.ingredients) {
      const k = keyOf(ing.name);
      const cur = need.get(k);
      need.set(k, {
        name: cur?.name ?? byKey(k)?.name ?? ing.name,
        grams: (cur?.grams ?? 0) + ing.grams,
      });
    }
  const have = new Map<string, number>();
  for (const p of pantry) {
    const k = keyOf(p.name);
    have.set(k, p.grams === null ? Infinity : (have.get(k) ?? 0) + p.grams);
  }
  return [...need]
    .map(([k, v]) => ({
      name: v.name,
      grams: Math.ceil((v.grams - (have.get(k) ?? 0)) / 10) * 10,
    }))
    .filter((x) => x.grams > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}
