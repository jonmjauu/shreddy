import "server-only";
import {
  completeJson,
  DEFAULT_TEXT_MODEL,
  isAiConfigured,
} from "@/lib/ai/openrouter";
import { todayISO } from "@/lib/dates";
import { getFoodLogs, searchLocalFoods } from "@/lib/data/food";
import { getPantry } from "@/lib/data/pantry";
import { getActiveGoal } from "@/lib/data/profile";
import { sum, type Macros } from "@/lib/nutrition/totals";
import { identify, type Category } from "@/lib/pantry/knowledge";
import {
  defaultSides,
  dinnerTarget,
  fromKnown,
  looksLikeProtein,
  parseMainText,
  planDinner,
  ruleSides,
  validDinnerFood,
  type DinnerFood,
  type DinnerPlan,
} from "@/lib/plan/dinner";
import { newId, nowISO } from "@/lib/server-action";
import { getStore } from "@/lib/storage";
import type { FoodLog } from "@/lib/storage/types";

export type DinnerSuggestion = {
  main: DinnerFood;
  /** Grams the user said they have (fixed), or null to let the planner size it. */
  mainGrams: number | null;
  options: DinnerFood[];
  selected: string[];
  plan: DinnerPlan;
  target: Macros;
  personal: boolean;
  source: "ai" | "rules";
  note: string | null;
};

/** What's left of today's targets. */
export async function remainingToday(day = todayISO()) {
  const [goal, logs] = await Promise.all([getActiveGoal(day), getFoodLogs(day)]);
  if (!goal) return null;
  const t = sum(logs);
  return {
    kcal: goal.kcalTarget - t.kcal,
    proteinG: goal.proteinG - t.proteinG,
    carbsG: goal.carbsG - t.carbsG,
    fatG: goal.fatG - t.fatG,
  };
}

export class DinnerError extends Error {}

/**
 * From "300 g entrecôte" to a sized plate: works out what the main is, suggests sides (AI if
 * set up, otherwise the built-in pairing table) and sizes everything to today's remaining macros.
 */
export async function suggestDinner(input: {
  text: string;
  day?: string;
  reserveKcal?: number;
  useAi?: boolean;
}): Promise<DinnerSuggestion> {
  const day = input.day ?? todayISO();
  const { name, grams } = parseMainText(input.text.slice(0, 200));
  if (name.length < 2) throw new DinnerError("Type what you're having, e.g. 300 g entrecôte");

  const [remaining, pantry] = await Promise.all([remainingToday(day), getPantry()]);
  const { target, personal } = dinnerTarget(remaining, input.reserveKcal);
  const pantryKeys = new Set(
    pantry.map((p) => identify(p.name)?.key).filter((k): k is string => !!k),
  );

  // 1. What is the main? Built-in list, then your saved foods, then the AI.
  let main: DinnerFood | null = null;
  let category: Category | null = null;
  const known = identify(name);
  if (known) {
    main = fromKnown(known, "main");
    main.name = capitalise(name);
    category = known.category;
  } else {
    const local = (await searchLocalFoods(name))[0];
    if (local)
      main = {
        name: local.name,
        role: "main",
        per100: {
          kcal: local.kcal,
          proteinG: local.proteinG,
          carbsG: local.carbsG,
          fatG: local.fatG,
        },
        portion: 200,
        reason: null,
        inPantry: false,
      };
  }
  const isProtein = known
    ? ["red-meat", "poultry", "fish", "eggs", "legumes"].includes(known.category)
    : main
      ? looksLikeProtein(main.per100)
      : true;

  // 2. Sides: ask the AI for ideas that suit this main; fall back to the pairing table.
  let source: "ai" | "rules" = "rules";
  let note: string | null = null;
  let options: DinnerFood[] = [];
  if ((input.useAi ?? true) && isAiConfigured()) {
    try {
      const ai = await aiDinner(name, main, target, pantry.map((p) => p.name));
      main ??= ai.main;
      options = ai.sides;
      source = "ai";
    } catch (e) {
      note = `AI unavailable (${e instanceof Error ? e.message : "error"}); showing built-in sides.`;
    }
  }
  if (!main)
    throw new DinnerError(
      `Shreddy doesn't know "${name}" yet. Log it once from food search (or add an OpenRouter key) and try again.`,
    );
  if (options.length === 0)
    options = ruleSides({ name: main.name, category, isProtein }, pantryKeys);

  const sides = defaultSides(main, options, target);
  return {
    main,
    mainGrams: grams,
    options,
    selected: sides.map((s) => s.name),
    plan: planDinner({ main, mainGrams: grams, sides, target }),
    target,
    personal,
    source,
    note,
  };
}

/** Re-plan with the sides the user picked (no AI call). */
export async function replanDinner(input: {
  main: unknown;
  mainGrams: number | null;
  sides: unknown[];
  day?: string;
  reserveKcal?: number;
}): Promise<DinnerPlan & { personal: boolean }> {
  const main = validDinnerFood(input.main);
  if (!main) throw new DinnerError("Invalid main");
  const sides = input.sides
    .slice(0, 8)
    .map(validDinnerFood)
    .filter((s): s is DinnerFood => s !== null);
  const remaining = await remainingToday(input.day);
  const { target, personal } = dinnerTarget(remaining, input.reserveKcal);
  const mainGrams =
    input.mainGrams !== null && input.mainGrams >= 10 && input.mainGrams <= 3000
      ? Math.round(input.mainGrams)
      : null;
  return { ...planDinner({ main, mainGrams, sides, target }), personal };
}

/** Logs every part of the plate as dinner (a nutrition snapshot per part). */
export async function logDinner(input: {
  parts: { food: unknown; grams: number }[];
  day?: string;
}): Promise<FoodLog[]> {
  const day = input.day ?? todayISO();
  const store = getStore();
  const out: FoodLog[] = [];
  for (const p of input.parts.slice(0, 8)) {
    const food = validDinnerFood(p.food);
    const grams = Math.round(Number(p.grams));
    if (!food || !(grams >= 1 && grams <= 3000)) continue;
    const f = grams / 100;
    out.push(
      await store.put("foodLogs", {
        id: newId(),
        foodId: null,
        loggedOn: day,
        meal: "dinner",
        grams,
        foodName: food.name,
        kcal: Math.round(food.per100.kcal * f),
        proteinG: Math.round(food.per100.proteinG * f * 10) / 10,
        carbsG: Math.round(food.per100.carbsG * f * 10) / 10,
        fatG: Math.round(food.per100.fatG * f * 10) / 10,
        createdAt: nowISO(),
      }),
    );
  }
  if (!out.length) throw new DinnerError("Nothing to log");
  return out;
}

// ---------- AI ----------

const PER100 = {
  type: "object",
  additionalProperties: false,
  required: ["kcal", "proteinG", "carbsG", "fatG"],
  properties: {
    kcal: { type: "number" },
    proteinG: { type: "number" },
    carbsG: { type: "number" },
    fatG: { type: "number" },
  },
} as const;

const DINNER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["main", "sides"],
  properties: {
    main: {
      type: "object",
      additionalProperties: false,
      required: ["name", "per100", "portion"],
      properties: {
        name: { type: "string" },
        per100: PER100,
        portion: { type: "number" },
      },
    },
    sides: {
      type: "array",
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "role", "per100", "portion", "reason", "inPantry"],
        properties: {
          name: { type: "string" },
          role: { type: "string", enum: ["protein", "starch", "veg", "sauce"] },
          per100: PER100,
          portion: { type: "number" },
          reason: { type: "string" },
          inPantry: { type: "boolean" },
        },
      },
    },
  },
} as const;

/** Side ideas only: the AI never sets the grams, the planner does. */
async function aiDinner(
  name: string,
  known: DinnerFood | null,
  target: Macros,
  pantry: string[],
): Promise<{ main: DinnerFood | null; sides: DinnerFood[] }> {
  const out = await completeJson<{
    main: { name: string; per100: Macros; portion: number };
    sides: unknown[];
  }>({
    model: process.env.OPENROUTER_MODEL || DEFAULT_TEXT_MODEL,
    schemaName: "dinner_sides",
    schema: DINNER_SCHEMA as unknown as Record<string, unknown>,
    messages: [
      {
        role: "system",
        content:
          "You are a practical sports-nutrition cook. Metric units. Nutrition values are per 100 g as eaten (cooked where relevant) and must be realistic. Suggest 2-4 options per role that genuinely go with the main: starch (carbs), veg, sauce (sauce or fat); add protein options only if the main is not itself a protein. Prefer pantry items and mark them inPantry=true. Reasons under 10 words. Never invent pantry items.",
      },
      {
        role: "user",
        content: `Dinner main: ${name}.${known ? ` (per 100 g: ${known.per100.kcal} kcal, ${known.per100.proteinG} g protein)` : ""}\nThe plate should come to about ${Math.round(target.kcal)} kcal, ${Math.round(target.proteinG)} g protein, ${Math.round(target.carbsG)} g carbs, ${Math.round(target.fatG)} g fat.\nPantry: ${pantry.slice(0, 40).join(", ") || "(empty)"}`,
      },
    ],
  });
  const sides = (out.sides ?? [])
    .map(validDinnerFood)
    .filter((s): s is DinnerFood => s !== null && s.role !== "main");
  const main = validDinnerFood({
    ...out.main,
    name: capitalise(name),
    role: "main",
    reason: null,
    inPantry: false,
  });
  return { main, sides };
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
