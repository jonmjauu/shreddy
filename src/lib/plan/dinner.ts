/**
 * Dinner planner: start from a main ("300 g entrecôte"), suggest sides that go with it, and
 * size every part so the plate fits what's left of today's calories and macros.
 *
 * Pure (no database, no AI) so the web page can re-plan instantly in the browser when sides
 * are toggled. AI side ideas and food lookups live in src/lib/services/dinner.ts.
 */
import type { Macros } from "@/lib/nutrition/totals";
import { FOODS, PAIRINGS, type Category, type KnownFood } from "@/lib/pantry/knowledge";
import { solvePortions, type PortionItem } from "./portions";

export type DinnerRole = "main" | "protein" | "starch" | "veg" | "sauce";

export type DinnerFood = {
  name: string;
  role: DinnerRole;
  /** Nutrition per 100 g. */
  per100: Macros;
  /** A normal portion in grams. */
  portion: number;
  reason: string | null;
  inPantry: boolean;
};

export type PlannedPart = DinnerFood & { grams: number; macros: Macros };

export type DinnerPlan = {
  parts: PlannedPart[];
  totals: Macros;
  target: Macros;
  diff: Macros;
  notes: string[];
};

export const ROLE_LABEL: Record<DinnerRole, string> = {
  main: "Main",
  protein: "Protein",
  starch: "Carbs",
  veg: "Vegetables",
  sauce: "Sauce or fat",
};

/** Used when no goal is set: a typical dinner. */
export const DEFAULT_DINNER: Macros = {
  kcal: 700,
  proteinG: 45,
  carbsG: 70,
  fatG: 25,
};

const PROTEIN_CATS: Category[] = [
  "red-meat",
  "poultry",
  "fish",
  "eggs",
  "legumes",
];
const ROLE_OF: Partial<Record<Category, Exclude<DinnerRole, "main">>> = {
  "red-meat": "protein",
  poultry: "protein",
  fish: "protein",
  eggs: "protein",
  legumes: "protein",
  grains: "starch",
  potato: "starch",
  veg: "veg",
  sauce: "sauce",
  fat: "sauce",
};
/** Not dinner sides even though their category fits. */
const NOT_SIDES = new Set(["oats"]);

/** "300 g entrecôte", "entrecote 0.3kg" → { name: "entrecôte", grams: 300 }. */
export function parseMainText(text: string): { name: string; grams: number | null } {
  const m = text.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gram|grams)\b/i);
  let grams: number | null = null;
  let name = text;
  if (m) {
    const n = Number(m[1].replace(",", "."));
    grams = m[2].toLowerCase() === "kg" ? n * 1000 : n;
    name = text.replace(m[0], " ");
  }
  name = name.replace(/\s+/g, " ").replace(/^(of|av)\s+/i, "").trim();
  return {
    name,
    grams: grams !== null && grams >= 10 && grams <= 3000 ? Math.round(grams) : null,
  };
}

/** Whether a food is mostly protein (a main) by its macros, for foods outside the built-in list. */
export function looksLikeProtein(per100: Macros) {
  return per100.kcal > 0 && (per100.proteinG * 4) / per100.kcal >= 0.3;
}

export function fromKnown(
  food: KnownFood,
  role: DinnerRole,
  opts: { reason?: string | null; inPantry?: boolean } = {},
): DinnerFood {
  return {
    name: food.name,
    role,
    per100: { ...food.per100 },
    portion: food.portion,
    reason: opts.reason ?? null,
    inPantry: opts.inPantry ?? false,
  };
}

/**
 * Built-in side options for a main, best first in each role: classic pairings for the main's
 * category first, then what's in the pantry, then the rest.
 */
export function ruleSides(
  main: { name: string; category: Category | null; isProtein: boolean },
  pantryKeys: Set<string> = new Set(),
  perRole = 4,
): DinnerFood[] {
  const pairs = main.category ? PAIRINGS[main.category] : [];
  const rank = (f: KnownFood) => {
    const i = pairs.indexOf(f.key);
    return (i === -1 ? 100 : i) - (pantryKeys.has(f.key) ? 50 : 0);
  };
  const roles: Exclude<DinnerRole, "main">[] = main.isProtein
    ? ["starch", "veg", "sauce"]
    : ["protein", "veg", "sauce"];
  const mainName = main.name.toLowerCase();
  const out: DinnerFood[] = [];
  for (const role of roles) {
    FOODS.filter(
      (f) =>
        ROLE_OF[f.category] === role &&
        !NOT_SIDES.has(f.key) &&
        !mainName.includes(f.name.toLowerCase()) &&
        // Protein options for a carb main: real mains only.
        (role !== "protein" || PROTEIN_CATS.includes(f.category)),
    )
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, perRole)
      .forEach((f) =>
        out.push(
          fromKnown(f, role, {
            inPantry: pantryKeys.has(f.key),
            reason: pantryKeys.has(f.key)
              ? "You have it"
              : pairs.includes(f.key)
                ? `Classic with ${main.name.toLowerCase()}`
                : null,
          }),
        ),
      );
  }
  return out;
}

/** Picks a sensible default plate from the options for this target. */
export function defaultSides(
  main: DinnerFood,
  options: DinnerFood[],
  target: Macros,
): DinnerFood[] {
  const first = (role: DinnerRole) => options.find((o) => o.role === role);
  const picks: DinnerFood[] = [];
  // Protein options are only offered when the main isn't one (e.g. pasta).
  const protein = first("protein");
  if (protein) picks.push(protein);
  const starch = first("starch");
  if (starch && target.carbsG >= 25) picks.push(starch);
  const veg = first("veg");
  if (veg) picks.push(veg);
  // A sauce only when there's fat left after a normal portion of the main.
  const mainFat = (main.per100.fatG * main.portion) / 100;
  const sauce = first("sauce");
  if (sauce && target.fatG - mainFat >= 10) picks.push(sauce);
  return picks;
}

function bounds(f: DinnerFood): Pick<PortionItem, "min" | "max" | "step"> {
  switch (f.role) {
    case "main":
    case "protein":
      return {
        min: Math.max(60, Math.round(f.portion * 0.5)),
        max: Math.round(f.portion * 2),
        step: 10,
      };
    case "starch":
      return { min: 40, max: Math.round(f.portion * 1.8), step: 10 };
    case "veg":
      return { min: 60, max: 300, step: 10 };
    case "sauce":
      return {
        min: Math.max(5, Math.round(f.portion * 0.4)),
        max: Math.max(15, Math.round(f.portion * 1.5)),
        step: 5,
      };
  }
}

/**
 * Sizes the plate. If `mainGrams` is set the main is used as is (you have a 300 g steak) and
 * only the sides move; otherwise the main is sized too.
 */
export function planDinner(input: {
  main: DinnerFood;
  mainGrams: number | null;
  sides: DinnerFood[];
  target: Macros;
}): DinnerPlan {
  const { main, sides } = input;
  const target = clampTarget(input.target);
  const foods = [main, ...sides];
  const items: PortionItem[] = foods.map((f, i) => ({
    name: f.name,
    per100: f.per100,
    portion: f.portion,
    ...bounds(f),
    fixedGrams: i === 0 ? input.mainGrams : null,
  }));
  const res = solvePortions(items, target);
  const parts: PlannedPart[] = foods.map((f, i) => ({
    ...f,
    grams: res.grams[i],
    macros: macrosFor(f.per100, res.grams[i]),
  }));

  const notes: string[] = [];
  if (input.target.kcal <= 0) {
    notes.push(
      "You've already reached today's calories, so this is the smallest sensible plate.",
    );
  } else if (input.target.kcal < 300) {
    notes.push(
      `Only ${Math.round(input.target.kcal)} kcal left today, so this is a light plate and may go a little over.`,
    );
  }
  if (input.mainGrams !== null) {
    const mainKcal = (main.per100.kcal * input.mainGrams) / 100;
    if (mainKcal > target.kcal * 0.8) {
      const free = solvePortions(
        items.map((it, i) => (i === 0 ? { ...it, fixedGrams: null } : it)),
        target,
      );
      if (free.grams[0] < input.mainGrams - 10)
        notes.push(
          `${input.mainGrams} g of ${main.name.toLowerCase()} is ${Math.round(mainKcal)} kcal on its own. About ${free.grams[0]} g fits today with sides; save the rest for tomorrow.`,
        );
    }
  }
  if (Math.abs(res.diff.kcal) > 80 && target.kcal >= 300) {
    notes.push(
      res.diff.kcal > 0
        ? `This lands ${res.diff.kcal} kcal over; the closest these foods allow. Try a leaner side or drop the sauce.`
        : `This lands ${-res.diff.kcal} kcal under; add a side or a bigger carb portion to fill it.`,
    );
  }
  if (res.diff.proteinG < -15)
    notes.push(
      `Protein is ${-res.diff.proteinG} g short of today's target; a bigger main or a protein side would close it.`,
    );

  return { parts, totals: res.totals, target: roundAll(target), diff: res.diff, notes };
}

/** What's left today, less anything kept back for later (e.g. an evening snack). */
export function dinnerTarget(
  remaining: Macros | null,
  reserveKcal = 0,
): { target: Macros; personal: boolean } {
  if (!remaining) return { target: DEFAULT_DINNER, personal: false };
  const kcal = Math.max(0, remaining.kcal - Math.max(0, reserveKcal));
  // The reserve comes out of carbs and fat; protein for the day should still be met.
  const share = remaining.kcal > 0 ? kcal / remaining.kcal : 0;
  return {
    target: {
      kcal,
      proteinG: Math.max(0, remaining.proteinG),
      carbsG: Math.max(0, remaining.carbsG * share),
      fatG: Math.max(0, remaining.fatG * share),
    },
    personal: true,
  };
}

/** A plate still needs food on it when the day is used up: aim at a small plate instead of zero. */
function clampTarget(t: Macros): Macros {
  if (t.kcal >= 250) return t;
  return {
    kcal: 250,
    proteinG: Math.max(t.proteinG, 25),
    carbsG: Math.max(t.carbsG, 10),
    fatG: Math.max(t.fatG, 8),
  };
}

export function macrosFor(per100: Macros, grams: number): Macros {
  const f = grams / 100;
  return roundAll({
    kcal: per100.kcal * f,
    proteinG: per100.proteinG * f,
    carbsG: per100.carbsG * f,
    fatG: per100.fatG * f,
  });
}

const roundAll = (m: Macros): Macros => ({
  kcal: Math.round(m.kcal),
  proteinG: Math.round(m.proteinG),
  carbsG: Math.round(m.carbsG),
  fatG: Math.round(m.fatG),
});

/** Checks a food sent back by a client (web or app) before planning or logging with it. */
export function validDinnerFood(raw: unknown): DinnerFood | null {
  const f = raw as Partial<DinnerFood> | null;
  if (!f || typeof f.name !== "string" || !f.name.trim()) return null;
  if (!["main", "protein", "starch", "veg", "sauce"].includes(String(f.role)))
    return null;
  const p = f.per100 as Partial<Macros> | undefined;
  const ok = (v: unknown, max: number) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;
  if (
    !p ||
    !ok(p.kcal, 900) ||
    !ok(p.proteinG, 100) ||
    !ok(p.carbsG, 100) ||
    !ok(p.fatG, 100) ||
    !ok(f.portion, 1000) ||
    f.portion! < 1
  )
    return null;
  return {
    name: f.name.trim().slice(0, 120),
    role: f.role as DinnerRole,
    per100: {
      kcal: p.kcal!,
      proteinG: p.proteinG!,
      carbsG: p.carbsG!,
      fatG: p.fatG!,
    },
    portion: Math.round(f.portion!),
    reason: typeof f.reason === "string" ? f.reason.slice(0, 120) : null,
    inPantry: f.inPantry === true,
  };
}
