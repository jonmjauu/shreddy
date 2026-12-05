import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isOfflineOp, type OfflineOp } from "./ops";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shreddy-sync-"));
process.env.DATABASE_URL = `file:${path.join(tmp, "db.sqlite")}`;

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("offline sync", async () => {
  const { applyOps } = await import("./apply");
  const { getStore } = await import("@/lib/storage");

  it("applies each op once, even when retried", async () => {
    const ops: OfflineOp[] = [
      { id: id(1), kind: "water", day: "2026-12-05", ml: 500 },
      { id: id(2), kind: "water", day: "2026-12-05", ml: 250 },
      { id: id(3), kind: "weight", day: "2026-12-05", kg: 84.2 },
      {
        id: id(4),
        kind: "food",
        day: "2026-12-05",
        meal: "lunch",
        name: "Chicken wrap",
        grams: 250,
        kcal: 520,
        proteinG: 38,
        carbsG: 50,
        fatG: 16,
      },
      {
        id: id(5),
        kind: "set",
        at: "2026-12-05T17:00:00.000Z",
        exerciseId: "lib:bench-press",
        reps: 8,
        weightKg: 60,
      },
      {
        id: id(6),
        kind: "set",
        at: "2026-12-05T17:03:00.000Z",
        exerciseId: "lib:bench-press",
        reps: 7,
        weightKg: 60,
      },
      {
        id: id(7),
        kind: "habit",
        day: "2026-12-05",
        sleepH: 7.5,
        steps: null,
        mood: 4,
      },
    ];
    expect(await applyOps(ops)).toHaveLength(7);
    expect(await applyOps(ops)).toHaveLength(7); // retry: nothing applied twice
    const store = getStore();
    const habit = (await store.list("habitLogs"))[0];
    expect(habit).toMatchObject({ waterMl: 750, sleepH: 7.5, mood: 4 });
    expect((await store.list("bodyMetrics"))[0].weightKg).toBe(84.2);
    expect(await store.list("foodLogs")).toHaveLength(1);
    const workouts = await store.list("workouts");
    expect(workouts).toHaveLength(1);
    expect(workouts[0]).toMatchObject({
      notes: "Logged offline",
      endedAt: "2026-12-05T17:03:00.000Z",
    });
    const sets = (await store.list("workoutSets")).sort(
      (a, b) => a.setNo - b.setNo,
    );
    expect(sets.map((s) => [s.setNo, s.reps])).toEqual([
      [1, 8],
      [2, 7],
    ]);
  });

  it("rejects malformed ops", () => {
    expect(
      isOfflineOp({ id: id(9), kind: "water", day: "2026-12-05", ml: 99999 }),
    ).toBe(false);
    expect(
      isOfflineOp({ id: "x", kind: "weight", day: "2026-12-05", kg: 80 }),
    ).toBe(false);
    expect(isOfflineOp({ id: id(9), kind: "drop-table" })).toBe(false);
  });
});
