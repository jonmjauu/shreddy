import { describe, expect, it } from "vitest";
import { detectPRs, e1rm, volumeKg } from "./stats";
import type { WorkoutSet } from "@/lib/storage/types";

const set = (
  id: string,
  reps: number,
  weightKg: number | null,
  isWarmup = false,
): WorkoutSet => ({
  id,
  workoutId: "w",
  exerciseId: "lib:bench-press",
  setNo: 1,
  reps,
  weightKg,
  rpe: null,
  isWarmup,
});

describe("e1rm", () => {
  it("uses Epley", () => {
    expect(e1rm(100, 5)).toBe(116.7);
    expect(e1rm(100, 1)).toBe(100);
  });
});

describe("detectPRs", () => {
  const history = [set("a", 5, 100), set("b", 8, 90), set("w", 10, 140, true)];

  it("flags heavier weight and better e1RM", () => {
    expect(detectPRs(history, set("n", 3, 110)).map((p) => p.kind)).toEqual([
      "weight",
      "e1rm",
    ]);
  });
  it("flags an e1RM PR at the same weight with more reps", () => {
    expect(detectPRs(history, set("n", 7, 100)).map((p) => p.kind)).toEqual([
      "e1rm",
    ]);
  });
  it("ignores warm-ups on both sides", () => {
    expect(detectPRs(history, set("n", 1, 130, true))).toEqual([]);
    expect(detectPRs(history, set("n", 5, 120)).map((p) => p.kind)).toContain(
      "weight",
    );
  });
  it("is quiet on the first ever set", () => {
    expect(detectPRs([], set("n", 5, 60))).toEqual([]);
  });
  it("tracks reps for bodyweight work", () => {
    expect(detectPRs([set("a", 10, null)], set("n", 12, null))).toEqual([
      { kind: "reps", label: "Most reps ever: 12" },
    ]);
  });
});

describe("volumeKg", () => {
  it("sums working sets only", () => {
    expect(volumeKg([set("a", 5, 100), set("w", 10, 40, true)])).toBe(500);
  });
});
