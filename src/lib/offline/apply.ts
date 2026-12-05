import "server-only";
import { getStore } from "@/lib/storage";
import { newId, nowISO } from "@/lib/server-action";
import type { OfflineOp } from "./ops";

/**
 * Applies queued offline changes once each. Returns the ids that are now done (applied now or
 * earlier), so the device can drop them from its queue.
 */
export async function applyOps(ops: OfflineOp[]): Promise<string[]> {
  const store = getStore();
  const done: string[] = [];
  for (const op of ops) {
    if (await store.get("syncOps", op.id)) {
      done.push(op.id);
      continue;
    }
    await applyOne(op);
    await store.put("syncOps", {
      id: op.id,
      kind: op.kind,
      appliedAt: nowISO(),
    });
    done.push(op.id);
  }
  return done;
}

async function habitFor(day: string) {
  return (await getStore().list("habitLogs", { loggedOn: day }))[0];
}

async function applyOne(op: OfflineOp) {
  const store = getStore();
  switch (op.kind) {
    case "weight": {
      const m = (await store.list("bodyMetrics", { measuredOn: op.day }))[0];
      await store.put("bodyMetrics", {
        id: m?.id ?? op.id,
        measuredOn: op.day,
        weightKg: op.kg,
        bodyFatPct: m?.bodyFatPct ?? null,
        waistCm: m?.waistCm ?? null,
      });
      return;
    }
    case "water": {
      const h = await habitFor(op.day);
      await store.put("habitLogs", {
        id: h?.id ?? op.id,
        loggedOn: op.day,
        waterMl: Math.max(0, (h?.waterMl ?? 0) + op.ml),
        sleepH: h?.sleepH ?? null,
        steps: h?.steps ?? null,
        mood: h?.mood ?? null,
        source: h?.source ?? "manual",
      });
      return;
    }
    case "habit": {
      const h = await habitFor(op.day);
      await store.put("habitLogs", {
        id: h?.id ?? op.id,
        loggedOn: op.day,
        waterMl: h?.waterMl ?? null,
        sleepH: op.sleepH ?? h?.sleepH ?? null,
        steps: op.steps ?? h?.steps ?? null,
        mood: op.mood ?? h?.mood ?? null,
        source: h?.source ?? "manual",
      });
      return;
    }
    case "food":
      await store.put("foodLogs", {
        id: op.id,
        foodId: null,
        loggedOn: op.day,
        meal: op.meal,
        grams: op.grams,
        foodName: op.name,
        kcal: op.kcal,
        proteinG: op.proteinG,
        carbsG: op.carbsG,
        fatG: op.fatG,
        createdAt: nowISO(),
      });
      return;
    case "set": {
      // Into the running workout, else one "Logged offline" workout per day.
      const workouts = await store.list("workouts");
      const day = op.at.slice(0, 10);
      let w =
        workouts.find((x) => x.endedAt === null) ??
        workouts.find(
          (x) =>
            x.notes === "Logged offline" && x.startedAt.slice(0, 10) === day,
        );
      if (!w)
        w = await store.put("workouts", {
          id: newId(),
          routineId: null,
          exerciseIds: [],
          startedAt: op.at,
          endedAt: op.at,
          notes: "Logged offline",
        });
      if (w.notes === "Logged offline" && w.endedAt && op.at > w.endedAt)
        w = await store.put("workouts", { ...w, endedAt: op.at });
      if (!(w.exerciseIds ?? []).includes(op.exerciseId))
        w = await store.put("workouts", {
          ...w,
          exerciseIds: [...(w.exerciseIds ?? []), op.exerciseId],
        });
      const existing = await store.list("workoutSets", { workoutId: w.id });
      await store.put("workoutSets", {
        id: op.id,
        workoutId: w.id,
        exerciseId: op.exerciseId,
        setNo:
          existing.filter((s) => s.exerciseId === op.exerciseId).length + 1,
        reps: op.reps,
        weightKg: op.weightKg,
        rpe: null,
        isWarmup: false,
      });
      return;
    }
  }
}
