import { describe, expect, it } from "vitest";
import { portion, sum } from "./totals";

describe("portion and sum", () => {
  const oats = { kcal: 373, proteinG: 13, carbsG: 60, fatG: 7 };
  it("scales per-100 g values", () => {
    expect(portion(oats, 80)).toEqual({
      kcal: 298,
      proteinG: 10.4,
      carbsG: 48,
      fatG: 5.6,
    });
  });
  it("sums and rounds", () => {
    expect(sum([portion(oats, 80), portion(oats, 20)])).toEqual({
      kcal: 373,
      proteinG: 13,
      carbsG: 60,
      fatG: 7,
    });
  });
});
