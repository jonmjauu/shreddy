import { describe, expect, it } from "vitest";
import { bmrMifflinStJeor, computeTargets } from "./targets";

describe("bmrMifflinStJeor", () => {
  it("matches the published formula for a man", () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(
      bmrMifflinStJeor({
        sex: "male",
        ageYears: 30,
        heightCm: 180,
        weightKg: 80,
      }),
    ).toBe(1780);
  });

  it("matches the published formula for a woman", () => {
    // 10*60 + 6.25*165 - 5*28 - 161 = 1330.25
    expect(
      bmrMifflinStJeor({
        sex: "female",
        ageYears: 28,
        heightCm: 165,
        weightKg: 60,
      }),
    ).toBeCloseTo(1330.25);
  });
});

describe("computeTargets", () => {
  const base = {
    sex: "male",
    ageYears: 30,
    heightCm: 180,
    weightKg: 80,
    activityLevel: "moderate",
  } as const;

  it("maintenance equals TDEE", () => {
    const t = computeTargets({ ...base, goal: "maintain" });
    expect(t.tdee).toBe(Math.round(1780 * 1.55));
    expect(t.kcal).toBe(t.tdee);
  });

  it("losing 0.5 kg/week subtracts ~550 kcal/day", () => {
    const t = computeTargets({ ...base, goal: "lose", rateKgPerWeek: 0.5 });
    expect(t.tdee - t.kcal).toBe(550);
    expect(t.proteinG).toBe(160);
  });

  it("gaining adds calories", () => {
    const t = computeTargets({ ...base, goal: "gain", rateKgPerWeek: 0.25 });
    expect(t.kcal).toBeGreaterThan(t.tdee);
  });

  it("never goes below the safety floor", () => {
    const t = computeTargets({
      sex: "female",
      ageYears: 60,
      heightCm: 150,
      weightKg: 45,
      activityLevel: "sedentary",
      goal: "lose",
      rateKgPerWeek: 1,
    });
    expect(t.kcal).toBe(1200);
  });

  it("macros add up to roughly the calorie target", () => {
    const t = computeTargets({ ...base, goal: "lose", rateKgPerWeek: 0.5 });
    const fromMacros = t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9;
    expect(Math.abs(fromMacros - t.kcal)).toBeLessThan(15);
  });
});
