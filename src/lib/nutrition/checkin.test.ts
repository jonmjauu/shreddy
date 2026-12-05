import { describe, expect, it } from "vitest";
import { macrosForKcal, weeklyCheckIn, type CheckInInput } from "./checkin";

const base: CheckInInput = {
  avgWeightKg: 84.5,
  prevAvgWeightKg: 85,
  weighIns: 6,
  prevWeighIns: 6,
  avgKcal: 2200,
  loggedDays: 7,
  goal: { type: "lose", rateKgPerWeek: 0.5, kcalTarget: 2200 },
  sex: "male",
};

describe("weeklyCheckIn", () => {
  it("keeps targets when the trend matches the goal", () => {
    const r = weeklyCheckIn(base);
    expect(r.status).toBe("on-track");
    expect(r.newKcalTarget).toBe(2200);
  });
  it("lowers calories when weight isn't dropping, capped at 250", () => {
    const r = weeklyCheckIn({ ...base, avgWeightKg: 85 });
    expect(r.status).toBe("adjust");
    expect(r.newKcalTarget).toBe(1950);
  });
  it("raises calories when losing too fast", () => {
    const r = weeklyCheckIn({ ...base, avgWeightKg: 84.2 });
    // 0.8 kg/week vs 0.5 goal → ~330 kcal more, capped at +250
    expect(r.newKcalTarget).toBe(2450);
  });
  it("never goes below the floor", () => {
    const r = weeklyCheckIn({
      ...base,
      avgWeightKg: 85.3,
      avgKcal: 1600,
      goal: { ...base.goal, kcalTarget: 1600 },
    });
    expect(r.newKcalTarget).toBe(1500);
  });
  it("asks for more data with few weigh-ins or logs", () => {
    expect(weeklyCheckIn({ ...base, weighIns: 2 }).status).toBe("need-data");
    expect(weeklyCheckIn({ ...base, loggedDays: 3 }).status).toBe("need-data");
  });
  it("mentions adherence when intake is far from target", () => {
    expect(
      weeklyCheckIn({ ...base, avgKcal: 2800, avgWeightKg: 85.2 }).note,
    ).toMatch(/sticking closer/);
  });
});

describe("macrosForKcal", () => {
  it("keeps protein and splits the rest", () => {
    expect(macrosForKcal(2000, 160)).toEqual({
      kcal: 2000,
      proteinG: 160,
      fatG: 56,
      carbsG: 214,
    });
  });
});
