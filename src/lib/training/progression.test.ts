import { describe, expect, it } from "vitest";
import { LIBRARY } from "./library";
import { PROGRAMS, programPosition } from "./programs";
import { loadStep, roundLoad, suggestNext, swapOptions } from "./progression";

const squat = { primaryMuscle: "quads", equipment: "barbell" };
const bench = { primaryMuscle: "chest", equipment: "barbell" };
const pullup = { primaryMuscle: "back", equipment: "bodyweight" };
const sess = (w: number | null, ...reps: number[]) => ({
  sets: reps.map((r) => ({ reps: r, weightKg: w })),
});
const t = { sets: 3, reps: 8 };

describe("suggestNext", () => {
  it("starts fresh without history", () => {
    expect(suggestNext([], t, squat).kind).toBe("start");
  });
  it("adds 5 kg to a lower-body barbell lift when all reps were hit", () => {
    const s = suggestNext([sess(100, 8, 8, 8)], t, squat);
    expect(s).toMatchObject({ kind: "increase", weightKg: 105 });
  });
  it("adds 2.5 kg to upper-body barbell lifts", () => {
    expect(suggestNext([sess(60, 8, 8, 9)], t, bench).weightKg).toBe(62.5);
  });
  it("repeats the load after missed reps", () => {
    expect(suggestNext([sess(60, 8, 7, 6)], t, bench)).toMatchObject({
      kind: "repeat",
      weightKg: 60,
    });
  });
  it("deloads 10 % after three stalled sessions", () => {
    const h = [sess(60, 8, 7, 6), sess(60, 8, 7, 7), sess(60, 8, 8, 7)];
    expect(suggestNext(h, t, bench)).toMatchObject({
      kind: "deload",
      weightKg: 55,
    });
  });
  it("does not deload while reps are still climbing", () => {
    const h = [sess(60, 8, 8, 7), sess(60, 8, 7, 6), sess(60, 7, 6, 6)];
    expect(suggestNext(h, t, bench).kind).toBe("repeat");
  });
  it("adds reps for bodyweight moves", () => {
    expect(suggestNext([sess(null, 8, 8, 8)], t, pullup)).toMatchObject({
      kind: "increase",
      reps: 9,
      weightKg: null,
    });
  });
  it("goes lighter with one set fewer in a deload week", () => {
    expect(suggestNext([sess(100, 8, 8, 8)], t, squat, true)).toMatchObject({
      kind: "deload-week",
      sets: 2,
      weightKg: 90,
    });
  });
});

describe("loads", () => {
  it("steps and rounds by equipment", () => {
    expect(loadStep({ primaryMuscle: "biceps", equipment: "dumbbell" })).toBe(
      2,
    );
    expect(roundLoad(56.4, { equipment: "barbell" })).toBe(57.5);
    expect(roundLoad(13.4, { equipment: "dumbbell" })).toBe(13);
  });
});

describe("swapOptions", () => {
  const bp = LIBRARY.find((e) => e.id === "lib:bench-press")!;
  it("keeps the same main muscle", () => {
    const opts = swapOptions(bp, LIBRARY);
    expect(opts.length).toBeGreaterThan(0);
    expect(opts.every((o) => o.primaryMuscle === "chest")).toBe(true);
    expect(opts.some((o) => o.id === bp.id)).toBe(false);
  });
  it("avoids busy equipment", () => {
    expect(
      swapOptions(bp, LIBRARY, "equipment").every(
        (o) => o.equipment !== "barbell",
      ),
    ).toBe(true);
  });
  it("prefers stable machines, cables and dumbbells for injuries", () => {
    expect(["machine", "cable", "dumbbell"]).toContain(
      swapOptions(bp, LIBRARY, "injury")[0].equipment,
    );
  });
});

describe("programs", () => {
  it("only uses exercises from the library", () => {
    const ids = new Set(LIBRARY.map((e) => e.id));
    for (const p of PROGRAMS)
      for (const d of p.days)
        for (const [slug] of d.items) expect(ids).toContain(`lib:${slug}`);
  });
  it("tracks weeks and deload weeks", () => {
    const p = PROGRAMS.find((x) => x.id === "full-body-3")!;
    expect(programPosition(p, 0)).toMatchObject({ week: 1, deloadWeek: false });
    expect(programPosition(p, 12)).toMatchObject({ week: 5, deloadWeek: true });
    expect(programPosition(p, 24).finished).toBe(true);
  });
});
