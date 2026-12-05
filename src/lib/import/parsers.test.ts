import { describe, expect, it } from "vitest";
import {
  AppleHealthParser,
  mergeSummaries,
  parseCsv,
  parseGarminJson,
  toDay,
} from "./parsers";

const APPLE = `<?xml version="1.0" encoding="UTF-8"?>
<HealthData locale="nb_NO">
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Jon's iPhone" unit="count" creationDate="2026-12-01 09:00:00 +0100" startDate="2026-12-01 08:00:00 +0100" endDate="2026-12-01 08:30:00 +0100" value="3000"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Jon's iPhone" unit="count" creationDate="2026-12-01 19:00:00 +0100" startDate="2026-12-01 18:00:00 +0100" endDate="2026-12-01 18:30:00 +0100" value="2000"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Jon's Apple Watch" unit="count" creationDate="2026-12-01 19:00:00 +0100" startDate="2026-12-01 08:00:00 +0100" endDate="2026-12-01 18:30:00 +0100" value="6200"/>
 <Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Jon's Apple Watch" creationDate="2026-12-02 07:00:00 +0100" startDate="2026-12-01 23:30:00 +0100" endDate="2026-12-02 03:30:00 +0100" value="HKCategoryValueSleepAnalysisAsleepCore"/>
 <Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Jon's Apple Watch" creationDate="2026-12-02 07:00:00 +0100" startDate="2026-12-02 03:30:00 +0100" endDate="2026-12-02 06:45:00 +0100" value="HKCategoryValueSleepAnalysisAsleepDeep"/>
 <Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Jon's Apple Watch" creationDate="2026-12-02 07:00:00 +0100" startDate="2026-12-01 23:00:00 +0100" endDate="2026-12-02 07:00:00 +0100" value="HKCategoryValueSleepAnalysisInBed"/>
 <Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Scale" unit="kg" creationDate="2026-12-02 07:10:00 +0100" startDate="2026-12-02 07:10:00 +0100" endDate="2026-12-02 07:10:00 +0100" value="84.36"/>
 <Record type="HKQuantityTypeIdentifierHeartRate" sourceName="Watch" unit="count/min" startDate="2026-12-02 07:10:00 +0100" endDate="2026-12-02 07:10:00 +0100" value="60"/>
</HealthData>`;

describe("AppleHealthParser", () => {
  it("handles records split across chunks and avoids double counting", () => {
    const p = new AppleHealthParser();
    for (let i = 0; i < APPLE.length; i += 37) p.push(APPLE.slice(i, i + 37));
    expect(p.result()).toEqual([
      { day: "2026-12-01", steps: 6200 },
      { day: "2026-12-02", sleepH: 7.3, weightKg: 84.4 },
    ]);
  });
  it("skips data before the start day", () => {
    const p = new AppleHealthParser("2026-12-02");
    p.push(APPLE);
    expect(p.result().map((d) => d.day)).toEqual(["2026-12-02"]);
  });
});

describe("parseCsv", () => {
  it("reads Google Fit daily metrics", () => {
    const csv = `Date,Move Minutes count,Calories (kcal),Distance (m),Heart Points,Step count,Average weight (kg),Max weight (kg)
2026-12-01,45,2100.5,6000,30,8123,84.2,84.5
2026-12-02,20,1900,3000,10,4021,,`;
    expect(parseCsv(csv)).toEqual([
      { day: "2026-12-01", steps: 8123, weightKg: 84.2 },
      { day: "2026-12-02", steps: 4021 },
    ]);
  });
  it("reads a generic semicolon CSV with sleep in minutes and lb", () => {
    const csv = `dato;steps;sleep minutes;weight (lb)\n01.12.2026;9000;450;185`;
    expect(parseCsv(csv)).toEqual([
      { day: "2026-12-01", steps: 9000, sleepH: 7.5, weightKg: 83.9 },
    ]);
  });
  it("ignores unrelated CSVs", () => {
    expect(parseCsv("name,price\nmilk,20")).toEqual([]);
  });
});

describe("parseGarminJson", () => {
  it("reads daily summaries, sleep and weight", () => {
    const uds = JSON.stringify([
      {
        calendarDate: "2026-12-01",
        totalSteps: 10500,
        totalKilocalories: 2600,
      },
    ]);
    const sleep = JSON.stringify([
      {
        calendarDate: "2026-12-02",
        deepSleepSeconds: 5400,
        lightSleepSeconds: 14400,
        remSleepSeconds: 5400,
        awakeSleepSeconds: 600,
      },
    ]);
    const weight = JSON.stringify({
      dateWeightList: [{ calendarDate: "2026-12-02", weight: 84100 }],
    });
    expect(
      mergeSummaries(
        parseGarminJson(uds),
        parseGarminJson(sleep),
        parseGarminJson(weight),
      ),
    ).toEqual([
      { day: "2026-12-01", steps: 10500 },
      { day: "2026-12-02", sleepH: 7, weightKg: 84.1 },
    ]);
  });
  it("returns nothing for invalid JSON", () => {
    expect(parseGarminJson("{oops")).toEqual([]);
  });
});

describe("toDay", () => {
  it("normalises common formats", () => {
    expect(toDay("2026-12-01 07:00:00 +0100")).toBe("2026-12-01");
    expect(toDay("1.12.2026")).toBe("2026-12-01");
    expect(toDay("12/01/2026")).toBe("2026-12-01");
    expect(toDay("yesterday")).toBeNull();
  });
});
