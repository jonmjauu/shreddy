/** Changes made while offline, queued on the device and replayed by POST /api/sync. */

export type OfflineOp =
  | { id: string; kind: "weight"; day: string; kg: number }
  | { id: string; kind: "water"; day: string; ml: number }
  | {
      id: string;
      kind: "food";
      day: string;
      meal: "breakfast" | "lunch" | "dinner" | "snack";
      name: string;
      grams: number;
      kcal: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
    }
  | {
      id: string;
      kind: "set";
      at: string;
      exerciseId: string;
      reps: number;
      weightKg: number | null;
    }
  | {
      id: string;
      kind: "habit";
      day: string;
      sleepH: number | null;
      steps: number | null;
      mood: number | null;
    };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[0-9a-f-]{36}$/i;
const n = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const nOrNull = (v: unknown, min: number, max: number) =>
  v === null || n(v, min, max);

/** Strict validation: anything unexpected is dropped rather than half-applied. */
export function isOfflineOp(v: unknown): v is OfflineOp {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o.id !== "string" || !ID.test(o.id)) return false;
  switch (o.kind) {
    case "weight":
      return DAY.test(String(o.day)) && n(o.kg, 20, 400);
    case "water":
      return DAY.test(String(o.day)) && n(o.ml, -2000, 5000);
    case "food":
      return (
        DAY.test(String(o.day)) &&
        ["breakfast", "lunch", "dinner", "snack"].includes(String(o.meal)) &&
        typeof o.name === "string" &&
        o.name.length > 0 &&
        o.name.length <= 255 &&
        n(o.grams, 0, 10000) &&
        n(o.kcal, 0, 10000) &&
        n(o.proteinG, 0, 1000) &&
        n(o.carbsG, 0, 2000) &&
        n(o.fatG, 0, 1000)
      );
    case "set":
      return (
        typeof o.at === "string" &&
        !Number.isNaN(Date.parse(o.at)) &&
        typeof o.exerciseId === "string" &&
        o.exerciseId.length <= 64 &&
        n(o.reps, 1, 500) &&
        nOrNull(o.weightKg, 0, 1000)
      );
    case "habit":
      return (
        DAY.test(String(o.day)) &&
        nOrNull(o.sleepH, 0, 24) &&
        nOrNull(o.steps, 0, 200000) &&
        nOrNull(o.mood, 1, 5)
      );
    default:
      return false;
  }
}
