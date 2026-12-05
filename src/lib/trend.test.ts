import { describe, expect, it } from "vitest";
import { movingAverage } from "./trend";
import { addDays, ageOn, lastNDays } from "./dates";

describe("movingAverage", () => {
  it("averages over calendar days, skipping gaps", () => {
    const pts = [
      { day: "2026-12-01", value: 80 },
      { day: "2026-12-02", value: 81 },
      { day: "2026-12-09", value: 78 }, // 12-01 and 12-02 are outside its 7-day window
    ];
    expect(movingAverage(pts, 7).map((p) => p.avg)).toEqual([80, 80.5, 78]);
  });
});

describe("dates", () => {
  it("adds days across month ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("lists the last n days oldest first", () => {
    expect(lastNDays("2026-12-05", 3)).toEqual([
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
  });
  it("computes age on a day", () => {
    expect(ageOn("1990-12-06", "2026-12-05")).toBe(35);
    expect(ageOn("1990-12-05", "2026-12-05")).toBe(36);
  });
});

import { weeklyAverages } from "./trend";
import { weekStart } from "./dates";

describe("weeklyAverages", () => {
  it("groups by Monday-start week with change", () => {
    const pts = [
      { day: "2026-11-30", value: 80 }, // Mon
      { day: "2026-12-06", value: 79 }, // Sun, same week
      { day: "2026-12-07", value: 78.5 }, // next Mon
    ];
    expect(weeklyAverages(pts, weekStart)).toEqual([
      { week: "2026-11-30", avg: 79.5, count: 2, change: null },
      { week: "2026-12-07", avg: 78.5, count: 1, change: -1 },
    ]);
  });
});
