import { afterEach, describe, expect, it, vi } from "vitest";
import { identify } from "./knowledge";
import { getIdeas, ruleIdeas, type IdeasRequest } from "./ideas";

const base: IdeasRequest = {
  pantry: [],
  focus: null,
  remaining: null,
  goal: "lose",
  today: "2026-12-05",
  mode: "pantry",
};

describe("identify", () => {
  it("recognises free text, accents and Norwegian", () => {
    expect(identify("300 g entrecôte")?.key).toBe("steak");
    expect(identify("Kyllingfilet")?.key).toBe("chicken");
    expect(identify("sweet potato")?.key).toBe("sweet-potato"); // longest match wins over "potato"
    expect(identify("dragonfruit")).toBeNull();
  });
});

describe("ruleIdeas", () => {
  it("pairs entrecôte with steak sides and builds a meal from the pantry", () => {
    const ideas = ruleIdeas({
      ...base,
      focus: "entrecôte",
      pantry: [
        { name: "entrecôte", grams: 300, expiresOn: "2026-12-07" },
        { name: "asparagus", grams: 200, expiresOn: null },
      ],
    });
    expect(ideas.source).toBe("rules");
    expect(ideas.pairings.map((p) => p.name)).toContain("Potatoes (boiled)");
    expect(ideas.pairings.find((p) => p.name === "Asparagus")?.reason).toMatch(
      /You have it/,
    );
    const meal = ideas.meals[0];
    expect(meal.ingredients[0]).toEqual({
      name: "entrecôte",
      grams: 300,
      fromPantry: true,
    });
    expect(
      meal.ingredients.some((i) => i.name === "asparagus" && i.fromPantry),
    ).toBe(true);
    expect(meal.kcal).toBeGreaterThan(700);
  });

  it("in gap mode suggests protein that fits the remaining calories", () => {
    const ideas = ruleIdeas({
      ...base,
      mode: "gap",
      remaining: { kcal: 300, proteinG: 40, carbsG: 20, fatG: 5 },
    });
    expect(ideas.pairings.length).toBeGreaterThan(0);
    for (const p of ideas.pairings)
      expect(p.reason).toMatch(/g protein for \d+ kcal/);
  });
});

describe("getIdeas", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses rules without an API key", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    expect(
      (
        await getIdeas({
          ...base,
          pantry: [{ name: "salmon", grams: 200, expiresOn: null }],
        })
      ).source,
    ).toBe("rules");
  });

  it("falls back to rules with a note when the AI call fails", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "k");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 500 })),
    );
    const ideas = await getIdeas({
      ...base,
      pantry: [{ name: "salmon", grams: 200, expiresOn: null }],
    });
    expect(ideas.source).toBe("rules");
    expect(ideas.note).toMatch(/AI unavailable/);
  });

  it("returns AI ideas when the call succeeds", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "k");
    const answer = {
      pairings: [
        { name: "Chimichurri", reason: "Bright herbs cut the fat", grams: 30 },
      ],
      meals: [],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              choices: [{ message: { content: JSON.stringify(answer) } }],
            }),
          ),
      ),
    );
    const ideas = await getIdeas({
      ...base,
      focus: "entrecôte",
      pantry: [{ name: "entrecôte", grams: 300, expiresOn: null }],
    });
    expect(ideas).toMatchObject({ source: "ai", pairings: answer.pairings });
  });
});
