import { describe, expect, it } from "vitest";
import { byKey, identify } from "@/lib/pantry/knowledge";
import {
  defaultSides,
  dinnerTarget,
  fromKnown,
  parseMainText,
  planDinner,
  ruleSides,
  validDinnerFood,
} from "./dinner";
import { solvePortions } from "./portions";

const steak = () => fromKnown(identify("entrecôte")!, "main");
const steakSides = () =>
  ruleSides({ name: "Entrecôte", category: "red-meat", isProtein: true });

describe("parseMainText", () => {
  it("pulls grams out of the text", () => {
    expect(parseMainText("300 g entrecôte")).toEqual({ name: "entrecôte", grams: 300 });
    expect(parseMainText("entrecote 0.3kg")).toEqual({ name: "entrecote", grams: 300 });
    expect(parseMainText("salmon")).toEqual({ name: "salmon", grams: null });
  });
});

describe("solvePortions", () => {
  it("lands on the calorie target when the foods allow it", () => {
    const items = ["steak", "potato", "broccoli"].map((k) => {
      const f = byKey(k)!;
      return { name: f.name, per100: f.per100, portion: f.portion, min: 40, max: 600 };
    });
    const r = solvePortions(items, { kcal: 800, proteinG: 55, carbsG: 70, fatG: 30 });
    expect(Math.abs(r.diff.kcal)).toBeLessThan(40);
    r.grams.forEach((g) => expect(g % 5).toBe(0));
  });

  it("keeps a fixed amount and stays inside the bounds", () => {
    const f = byKey("rice")!;
    const r = solvePortions(
      [
        { name: "a", per100: byKey("steak")!.per100, portion: 200, min: 0, max: 0, fixedGrams: 300 },
        { name: f.name, per100: f.per100, portion: f.portion, min: 40, max: 300 },
      ],
      { kcal: 500, proteinG: 40, carbsG: 50, fatG: 20 },
    );
    expect(r.grams[0]).toBe(300);
    expect(r.grams[1]).toBe(40); // steak alone is over: rice drops to its minimum
  });
});

describe("ruleSides / defaultSides", () => {
  it("offers classic steak sides by role", () => {
    const opts = steakSides();
    expect(opts.find((o) => o.role === "starch")?.name).toMatch(/Potato/);
    expect(opts.some((o) => o.role === "veg")).toBe(true);
    expect(opts.some((o) => o.role === "sauce")).toBe(true);
    expect(opts.some((o) => o.role === "protein")).toBe(false);
  });

  it("puts pantry items first and offers protein for a carb main", () => {
    const opts = ruleSides(
      { name: "Pasta", category: "grains", isProtein: false },
      new Set(["salmon"]),
    );
    expect(opts.find((o) => o.role === "protein")?.name).toMatch(/Salmon/);
    expect(opts.find((o) => o.role === "protein")?.inPantry).toBe(true);
  });

  it("skips carbs when there are hardly any left", () => {
    const t = { kcal: 500, proteinG: 50, carbsG: 10, fatG: 25 };
    const picks = defaultSides(steak(), steakSides(), t);
    expect(picks.some((p) => p.role === "starch")).toBe(false);
    expect(picks.some((p) => p.role === "veg")).toBe(true);
  });
});

describe("planDinner", () => {
  const remaining = { kcal: 900, proteinG: 60, carbsG: 80, fatG: 30 };

  it("sizes steak and sides to what's left", () => {
    const { target } = dinnerTarget(remaining);
    const plan = planDinner({
      main: steak(),
      mainGrams: null,
      sides: defaultSides(steak(), steakSides(), target),
      target,
    });
    expect(Math.abs(plan.totals.kcal - 900)).toBeLessThan(100);
    expect(plan.parts[0].grams).toBeGreaterThanOrEqual(150);
    expect(plan.notes).toEqual([]);
  });

  it("explains when the whole steak doesn't fit", () => {
    const target = dinnerTarget({ kcal: 600, proteinG: 50, carbsG: 30, fatG: 20 }).target;
    const plan = planDinner({
      main: steak(),
      mainGrams: 300,
      sides: defaultSides(steak(), steakSides(), target),
      target,
    });
    expect(plan.parts[0].grams).toBe(300);
    expect(plan.notes.join(" ")).toMatch(/300 g of .* is 750 kcal.*About \d+ g fits/);
  });

  it("takes a reserve out of carbs and fat but not protein", () => {
    const { target } = dinnerTarget(remaining, 300);
    expect(target.kcal).toBe(600);
    expect(target.proteinG).toBe(60);
    expect(target.carbsG).toBeCloseTo(80 * (600 / 900));
  });

  it("uses a typical dinner when there's no goal", () => {
    expect(dinnerTarget(null).personal).toBe(false);
  });
});

describe("validDinnerFood", () => {
  it("rejects bad nutrition from a client", () => {
    const ok = steak();
    expect(validDinnerFood(ok)).toEqual(ok);
    expect(validDinnerFood({ ...ok, per100: { ...ok.per100, kcal: 5000 } })).toBeNull();
    expect(validDinnerFood({ ...ok, role: "dessert" })).toBeNull();
  });
});
