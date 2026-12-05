/**
 * Smart progression: what to lift next time, when to deload, and what to swap an exercise for.
 * Pure functions, so the rules are easy to test and to explain in the UI.
 *
 * Rules (double progression on a fixed rep target):
 * - Hit every target rep on every working set last session → add load
 *   (+5 kg barbell lower body, +2.5 kg other barbell/machine/cable, +2 kg dumbbells,
 *   +1 rep for bodyweight moves).
 * - Missed reps → repeat the same load.
 * - Stalled (no improvement in top load or reps over the last 3 sessions, with misses) → deload
 *   to 90 % of the load for a fresh run-up.
 * - Program deload weeks → 90 % load and one set fewer, whatever happened last time.
 */
import type { Exercise, WorkoutSet } from "@/lib/storage/types";

export type Target = { sets: number; reps: number };

/** Working sets of one past session of an exercise. */
export type Session = { sets: Pick<WorkoutSet, "reps" | "weightKg">[] };

export type Suggestion = {
  kind: "start" | "increase" | "repeat" | "deload" | "deload-week";
  sets: number;
  reps: number;
  weightKg: number | null;
  reason: string;
};

const LOWER = new Set(["quads", "hamstrings", "glutes", "calves"]);

/** Load step for one progression, in kg (0 means "add a rep instead"). */
export function loadStep(ex: Pick<Exercise, "primaryMuscle" | "equipment">) {
  const eq = (ex.equipment ?? "").toLowerCase();
  if (eq === "bodyweight") return 0;
  if (eq === "dumbbell") return 2;
  if (eq === "barbell" && LOWER.has(ex.primaryMuscle)) return 5;
  return 2.5;
}

/** Round to a loadable weight: 2.5 kg steps for barbells/machines, 1 kg for dumbbells. */
export function roundLoad(kg: number, ex: Pick<Exercise, "equipment">) {
  const step = (ex.equipment ?? "").toLowerCase() === "dumbbell" ? 1 : 2.5;
  return Math.max(0, Math.round(kg / step) * step);
}

const topWeight = (s: Session) =>
  Math.max(0, ...s.sets.map((x) => x.weightKg ?? 0));
const topReps = (s: Session) => Math.max(0, ...s.sets.map((x) => x.reps));
const hitAll = (s: Session, t: Target) =>
  s.sets.length >= t.sets && s.sets.every((x) => x.reps >= t.reps);

/**
 * @param history past sessions of this exercise, newest first (warm-ups already removed)
 * @param deloadWeek true during a program's scheduled deload week
 */
export function suggestNext(
  history: Session[],
  target: Target,
  ex: Pick<Exercise, "primaryMuscle" | "equipment">,
  deloadWeek = false,
): Suggestion {
  const last = history.find((s) => s.sets.length > 0);
  if (!last)
    return {
      kind: "start",
      ...target,
      weightKg: null,
      reason:
        loadStep(ex) === 0
          ? "First time: do what you can with good form."
          : "First time: pick a weight you could lift 2 more reps with.",
    };

  const w = topWeight(last);
  const step = loadStep(ex);
  const bodyweight = w === 0;

  if (deloadWeek)
    return {
      kind: "deload-week",
      sets: Math.max(1, target.sets - 1),
      reps: target.reps,
      weightKg: bodyweight ? null : roundLoad(w * 0.9, ex),
      reason: "Deload week: lighter and one set fewer so you recover.",
    };

  if (hitAll(last, target)) {
    if (bodyweight || step === 0)
      return {
        kind: "increase",
        sets: target.sets,
        reps: Math.min(topReps(last) + 1, target.reps + 10),
        weightKg: bodyweight ? null : w,
        reason: "All reps done last time: add a rep.",
      };
    return {
      kind: "increase",
      ...target,
      weightKg: roundLoad(w + step, ex),
      reason: `All ${target.sets}×${target.reps} done last time: +${step} kg.`,
    };
  }

  // Stalled: the last three sessions all missed and the top load/reps didn't improve.
  const recent = history.filter((s) => s.sets.length > 0).slice(0, 3);
  const stalled =
    recent.length === 3 &&
    recent.every((s) => !hitAll(s, target)) &&
    topWeight(recent[0]) <= topWeight(recent[2]) &&
    topReps(recent[0]) <= topReps(recent[2]);
  if (stalled && !bodyweight)
    return {
      kind: "deload",
      ...target,
      weightKg: roundLoad(w * 0.9, ex),
      reason: "Stuck for 3 sessions: drop 10 % and build back up.",
    };

  return {
    kind: "repeat",
    ...target,
    weightKg: bodyweight ? null : w,
    reason: "Some reps missed last time: same weight, beat your reps.",
  };
}

export type SwapReason = "equipment" | "injury" | "preference";

const STABLE = ["machine", "cable", "dumbbell"];

/**
 * Alternatives that train the same main muscle. "equipment" avoids the busy kind of equipment,
 * "injury" prefers stable machine/cable/dumbbell moves and avoids loading extra muscles.
 */
export function swapOptions(
  ex: Exercise,
  all: Exercise[],
  reason: SwapReason = "preference",
  limit = 5,
): Exercise[] {
  const shared = (o: Exercise) =>
    o.secondaryMuscles.filter((m) => ex.secondaryMuscles.includes(m)).length;
  return all
    .filter((o) => o.id !== ex.id && o.primaryMuscle === ex.primaryMuscle)
    .filter((o) => reason !== "equipment" || o.equipment !== ex.equipment)
    .map((o) => {
      let score = shared(o);
      if (reason === "injury") {
        score += STABLE.includes(o.equipment ?? "") ? 3 : 0;
        score -= o.secondaryMuscles.length;
      }
      if (reason === "preference" && o.equipment !== ex.equipment) score += 1;
      return { o, score };
    })
    .sort((a, b) => b.score - a.score || a.o.name.localeCompare(b.o.name))
    .slice(0, limit)
    .map((x) => x.o);
}
