/**
 * Meal ideas from what's in the pantry. Two engines with one output shape:
 * - AI (OpenRouter), when OPENROUTER_API_KEY is set;
 * - built-in rules (pairing table + rough macros), always available as fallback.
 */
import {
  completeJson,
  DEFAULT_TEXT_MODEL,
  isAiConfigured,
} from "@/lib/ai/openrouter";
import type { Macros } from "@/lib/nutrition/totals";
import { byKey, identify, PAIRINGS, type KnownFood } from "./knowledge";

export type PantryInput = {
  name: string;
  grams: number | null;
  expiresOn: string | null;
};

export type Ideas = {
  source: "ai" | "rules";
  pairings: { name: string; reason: string; grams: number }[];
  meals: {
    name: string;
    ingredients: { name: string; grams: number; fromPantry: boolean }[];
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    steps: string;
  }[];
  note: string | null;
};

const IDEAS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["pairings", "meals"],
  properties: {
    pairings: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "reason", "grams"],
        properties: {
          name: { type: "string" },
          reason: { type: "string" },
          grams: { type: "number" },
        },
      },
    },
    meals: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "name",
          "ingredients",
          "kcal",
          "proteinG",
          "carbsG",
          "fatG",
          "steps",
        ],
        properties: {
          name: { type: "string" },
          ingredients: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "grams", "fromPantry"],
              properties: {
                name: { type: "string" },
                grams: { type: "number" },
                fromPantry: { type: "boolean" },
              },
            },
          },
          kcal: { type: "number" },
          proteinG: { type: "number" },
          carbsG: { type: "number" },
          fatG: { type: "number" },
          steps: { type: "string" },
        },
      },
    },
  },
} as const;

export type IdeasRequest = {
  pantry: PantryInput[];
  /** The item just added, to focus pairings on. */
  focus: string | null;
  /** What's left of today's targets, if a goal is set. */
  remaining: Macros | null;
  goal: "lose" | "maintain" | "gain" | null;
  today: string;
  mode: "pantry" | "gap";
};

export async function getIdeas(
  req: IdeasRequest,
  opts: { useAi?: boolean } = {},
): Promise<Ideas> {
  if ((opts.useAi ?? true) && isAiConfigured()) {
    try {
      return await aiIdeas(req);
    } catch (e) {
      const fallback = ruleIdeas(req);
      return {
        ...fallback,
        note: `AI unavailable (${e instanceof Error ? e.message : "error"}); showing built-in ideas.`,
      };
    }
  }
  return ruleIdeas(req);
}

async function aiIdeas(req: IdeasRequest): Promise<Ideas> {
  const pantry = req.pantry
    .map(
      (p) =>
        `- ${p.name}${p.grams ? `, ${p.grams} g` : ""}${p.expiresOn ? `, expires ${p.expiresOn}` : ""}`,
    )
    .join("\n");
  const remaining = req.remaining
    ? `Remaining today: ${req.remaining.kcal} kcal, ${req.remaining.proteinG} g protein, ${req.remaining.carbsG} g carbs, ${req.remaining.fatG} g fat.`
    : "No calorie targets set.";
  const task =
    req.mode === "gap"
      ? "Suggest foods (pairings) and up to 3 meals or snacks that close today's remaining calories and protein as closely as possible, using pantry items first."
      : `Suggest up to 6 foods that pair well with ${req.focus ? `"${req.focus}"` : "the pantry items"} (pairings), and up to 3 complete meals built mainly from the pantry, using items that expire soonest first.`;

  const out = await completeJson<Omit<Ideas, "source" | "note">>({
    model: process.env.OPENROUTER_MODEL || DEFAULT_TEXT_MODEL,
    schemaName: "meal_ideas",
    schema: IDEAS_SCHEMA as unknown as Record<string, unknown>,
    messages: [
      {
        role: "system",
        content:
          "You are a practical sports-nutrition cook. Use metric units. Give realistic portion sizes in grams and realistic macro estimates for the whole meal. Keep reasons under 12 words and steps under 40 words. Mark ingredients the user already has with fromPantry=true. Never invent pantry items.",
      },
      {
        role: "user",
        content: `Today is ${req.today}. Goal: ${req.goal ?? "not set"}. ${remaining}\nPantry:\n${pantry || "(empty)"}\n\n${task}`,
      },
    ],
  });
  return {
    source: "ai",
    pairings: out.pairings ?? [],
    meals: (out.meals ?? []).map(roundMeal),
    note: null,
  };
}

const r1 = (n: number) => Math.round(n);
function roundMeal(m: Ideas["meals"][number]): Ideas["meals"][number] {
  return {
    ...m,
    kcal: r1(m.kcal),
    proteinG: r1(m.proteinG),
    carbsG: r1(m.carbsG),
    fatG: r1(m.fatG),
  };
}

// ---------- Rules engine ----------

function macrosFor(food: KnownFood, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: food.per100.kcal * f,
    proteinG: food.per100.proteinG * f,
    carbsG: food.per100.carbsG * f,
    fatG: food.per100.fatG * f,
  };
}

const MAIN_CATS = ["red-meat", "poultry", "fish", "eggs", "legumes", "dairy"];

export function ruleIdeas(req: IdeasRequest): Ideas {
  const known = req.pantry
    .map((p) => ({ item: p, food: identify(p.name) }))
    .filter((x): x is { item: PantryInput; food: KnownFood } => x.food !== null)
    // Expiring soonest first.
    .sort((a, b) =>
      (a.item.expiresOn ?? "9999") < (b.item.expiresOn ?? "9999") ? -1 : 1,
    );
  const haveKeys = new Set(known.map((k) => k.food.key));

  // Pairings for the focus item (or the most urgent known item).
  const focusFood =
    (req.focus && identify(req.focus)) || known[0]?.food || null;
  const pairings = focusFood
    ? PAIRINGS[focusFood.category]
        .map(byKey)
        .filter((f): f is KnownFood => !!f && f.key !== focusFood.key)
        .slice(0, 6)
        .map((f) => ({
          name: f.name,
          reason: haveKeys.has(f.key)
            ? `You have it; classic with ${focusFood.name.toLowerCase()}`
            : `Classic with ${focusFood.name.toLowerCase()}`,
          grams: f.portion,
        }))
    : [];

  // Meals: each main protein in the pantry + up to two companions (pantry first).
  const mains = known.filter((k) => MAIN_CATS.includes(k.food.category));
  const meals = mains.slice(0, 3).map(({ item, food }) => {
    const grams = Math.min(item.grams ?? food.portion, food.portion * 1.5);
    const sides = PAIRINGS[food.category]
      .map(byKey)
      .filter((f): f is KnownFood => !!f)
      .sort((a, b) => Number(haveKeys.has(b.key)) - Number(haveKeys.has(a.key)))
      .filter(
        (f, i, arr) => arr.findIndex((x) => x.category === f.category) === i,
      )
      .slice(0, 2);
    const parts = [
      { food, grams, fromPantry: true, label: item.name },
      ...sides.map((s) => ({
        food: s,
        grams: s.portion,
        fromPantry: haveKeys.has(s.key),
        label: known.find((k) => k.food.key === s.key)?.item.name ?? s.name,
      })),
    ];
    const t = parts
      .map((p) => macrosFor(p.food, p.grams))
      .reduce((a, b) => ({
        kcal: a.kcal + b.kcal,
        proteinG: a.proteinG + b.proteinG,
        carbsG: a.carbsG + b.carbsG,
        fatG: a.fatG + b.fatG,
      }));
    return roundMeal({
      name: `${food.name} with ${sides.map((s) => s.name.toLowerCase()).join(" and ")}`,
      ingredients: parts.map((p) => ({
        name: p.label,
        grams: Math.round(p.grams),
        fromPantry: p.fromPantry,
      })),
      ...t,
      steps: "",
    });
  });

  if (req.mode === "gap" && req.remaining) {
    return {
      source: "rules",
      pairings: gapFoods(req.remaining, haveKeys),
      meals: meals.filter((m) => m.kcal <= req.remaining!.kcal + 150),
      note: null,
    };
  }
  return {
    source: "rules",
    pairings,
    meals,
    note:
      known.length < req.pantry.length
        ? "Some items aren't in the built-in list; add an OpenRouter key for smarter ideas."
        : null,
  };
}

/** High-protein foods that fit in the remaining calories, pantry items first. */
function gapFoods(remaining: Macros, have: Set<string>) {
  const candidates = [
    "chicken",
    "cod",
    "tuna",
    "shrimp",
    "greek-yogurt",
    "cottage",
    "eggs",
    "salmon",
    "tofu",
  ]
    .map(byKey)
    .filter((f): f is KnownFood => !!f);
  const proteinNeeded = Math.max(0, remaining.proteinG);
  return candidates
    .map((f) => {
      const grams =
        proteinNeeded > 0
          ? Math.min(
              f.portion * 1.5,
              Math.round((proteinNeeded / f.per100.proteinG) * 100),
            )
          : f.portion;
      const kcal = Math.round((f.per100.kcal * grams) / 100);
      return { f, grams: Math.max(50, Math.round(grams / 10) * 10), kcal };
    })
    .filter((c) => c.kcal <= Math.max(150, remaining.kcal))
    .sort(
      (a, b) =>
        Number(have.has(b.f.key)) - Number(have.has(a.f.key)) ||
        b.f.per100.proteinG / b.f.per100.kcal -
          a.f.per100.proteinG / a.f.per100.kcal,
    )
    .slice(0, 5)
    .map((c) => ({
      name: c.f.name,
      grams: c.grams,
      reason: `${Math.round((c.f.per100.proteinG * c.grams) / 100)} g protein for ${c.kcal} kcal${have.has(c.f.key) ? ", you have it" : ""}`,
    }));
}
