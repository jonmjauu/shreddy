import { describe, expect, it } from "vitest";
import { dailyScore, streak, type DayInput } from "./score";

const day = (d: string, over: Partial<DayInput> = {}): DayInput => ({
  day: d,
  kcal: 2000,
  proteinG: 160,
  kcalTarget: 2000,
  proteinTarget: 160,
  sleepH: 8,
  steps: 9000,
  waterMl: 2500,
  mood: 4,
  trained: true,
  ...over,
});

describe("dailyScore", () => {
  it("gives 100 for a perfect day", () => {
    expect(dailyScore(day("2026-12-05")).score).toBe(100);
  });
  it("drops the parts that were missed", () => {
    const { score, parts } = dailyScore(
      day("2026-12-05", { sleepH: 6, kcal: 2500, mood: null }),
    );
    expect(score).toBe(55);
    expect(parts.filter((p) => p.points === 0).map((p) => p.key)).toEqual([
      "calories",
      "sleep",
      "mood",
    ]);
  });
  it("counts a very active rest day as training", () => {
    expect(
      dailyScore(
        day("2026-12-05", { trained: false, steps: 11000 }),
      ).parts.find((p) => p.key === "training")!.points,
    ).toBe(10);
  });
  it("scores zero on an empty day", () => {
    expect(
      dailyScore({
        day: "2026-12-05",
        kcal: null,
        proteinG: null,
        kcalTarget: 2000,
        proteinTarget: 160,
        sleepH: null,
        steps: null,
        waterMl: null,
        mood: null,
        trained: false,
      }).score,
    ).toBe(0);
  });
});

describe("streak", () => {
  const days = new Map(
    ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].map((d) => [
      d,
      day(d),
    ]),
  );
  const ok = (d: DayInput) => (d.sleepH ?? 0) >= 7;
  it("counts back from yesterday when today isn't done yet", () => {
    expect(streak(days, "2026-12-05", ok)).toBe(4);
  });
  it("includes today once done", () => {
    days.set("2026-12-05", day("2026-12-05"));
    expect(streak(days, "2026-12-05", ok)).toBe(5);
  });
  it("breaks on a missed day", () => {
    days.set("2026-12-03", day("2026-12-03", { sleepH: 5 }));
    expect(streak(days, "2026-12-05", ok)).toBe(2);
  });
});
