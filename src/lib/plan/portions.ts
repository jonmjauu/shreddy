/**
 * Sizes the parts of a meal so the whole plate lands on a macro target.
 *
 * A small box-constrained least-squares problem: minimise the relative miss on calories,
 * protein, carbs and fat, plus a gentle pull toward each item's normal portion so the plate
 * stays realistic (no 600 g of broccoli to fill a calorie gap). Solved by exact coordinate
 * descent, which converges for this convex problem and is plenty fast for a handful of items.
 */
import type { Macros } from "@/lib/nutrition/totals";

export type PortionItem = {
  name: string;
  /** Nutrition per 100 g. */
  per100: Macros;
  /** A normal portion in grams; the solver stays near it unless the target says otherwise. */
  portion: number;
  /** Allowed range in grams. */
  min: number;
  max: number;
  /** Rounding step for the result (10 g for meat, 5 g for most else). */
  step?: number;
  /** A fixed amount (e.g. "I have a 300 g entrecôte"). */
  fixedGrams?: number | null;
};

export type PortionResult = {
  grams: number[];
  totals: Macros;
  /** Total minus target; positive means over. */
  diff: Macros;
};

const KEYS = ["kcal", "proteinG", "carbsG", "fatG"] as const;

/**
 * How much each nutrient matters, relative to its own target. Calories matter most, then
 * protein; the carb/fat split is flexible as long as calories land.
 */
const WEIGHTS: Record<(typeof KEYS)[number], number> = {
  kcal: 10,
  proteinG: 4,
  carbsG: 0.5,
  fatG: 0.5,
};
/** Going over on protein is fine (it's a floor, not a cap), so overshoot costs little. */
const PROTEIN_OVER = 0.15;
/** Pull toward normal portions. Small: the target wins when they disagree. */
const REALISM = 0.15;
/** Floors for the scale of each relative error, so tiny targets don't explode. */
const SCALE_FLOOR: Record<(typeof KEYS)[number], number> = {
  kcal: 150,
  proteinG: 15,
  carbsG: 20,
  fatG: 8,
};

export function totalsFor(items: Pick<PortionItem, "per100">[], grams: number[]) {
  const t: Macros = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 };
  items.forEach((it, i) => {
    for (const k of KEYS) t[k] += (it.per100[k] * grams[i]) / 100;
  });
  return t;
}

export function solvePortions(
  items: PortionItem[],
  target: Macros,
  opts: { rounds?: number } = {},
): PortionResult {
  const T = Object.fromEntries(
    KEYS.map((k) => [k, Math.max(0, target[k])]),
  ) as Macros;
  const w = Object.fromEntries(
    KEYS.map((k) => [k, WEIGHTS[k] / Math.max(SCALE_FLOOR[k], T[k]) ** 2]),
  ) as Macros;

  const lo = items.map((it) => it.fixedGrams ?? it.min);
  const hi = items.map((it) => it.fixedGrams ?? Math.max(it.min, it.max));
  const g = items.map((it, i) => clamp(it.fixedGrams ?? it.portion, lo[i], hi[i]));
  const a = items.map((it) =>
    Object.fromEntries(KEYS.map((k) => [k, it.per100[k] / 100])),
  ) as Macros[];

  for (let round = 0; round < (opts.rounds ?? 300); round++) {
    let moved = 0;
    for (let i = 0; i < items.length; i++) {
      if (lo[i] === hi[i]) continue;
      const tot = totalsFor(items, g);
      // f(g_i) = Σ_k w_k (r_k)^2 + REALISM ((g_i - p_i) / p_i)^2, r_k = tot_k - T_k
      let grad = 0;
      let curv = 0;
      for (const k of KEYS) {
        const r = tot[k] - T[k];
        const wk = k === "proteinG" && r > 0 ? w[k] * PROTEIN_OVER : w[k];
        grad += 2 * wk * a[i][k] * r;
        curv += 2 * wk * a[i][k] ** 2;
      }
      const p = Math.max(1, items[i].portion);
      grad += (2 * REALISM * (g[i] - p)) / p ** 2;
      curv += (2 * REALISM) / p ** 2;
      const next = clamp(g[i] - grad / curv, lo[i], hi[i]);
      moved = Math.max(moved, Math.abs(next - g[i]));
      g[i] = next;
    }
    if (moved < 0.01) break;
  }

  const grams = g.map((x, i) =>
    items[i].fixedGrams != null
      ? items[i].fixedGrams!
      : clamp(roundTo(x, items[i].step ?? 5), lo[i], hi[i]),
  );
  const totals = totalsFor(items, grams);
  const diff = Object.fromEntries(
    KEYS.map((k) => [k, totals[k] - T[k]]),
  ) as Macros;
  return { grams, totals: roundMacros(totals), diff: roundMacros(diff) };
}

export function roundMacros(m: Macros): Macros {
  return {
    kcal: Math.round(m.kcal),
    proteinG: Math.round(m.proteinG),
    carbsG: Math.round(m.carbsG),
    fatG: Math.round(m.fatG),
  };
}

const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));
const roundTo = (x: number, step: number) => Math.round(x / step) * step;
