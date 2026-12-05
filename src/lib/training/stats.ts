import type { WorkoutSet } from "@/lib/storage/types";

/** Estimated one-rep max (Epley). Only meaningful for 1 to 12 reps with load. */
export function e1rm(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  return reps === 1
    ? weightKg
    : Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export type PR = { kind: "weight" | "e1rm" | "reps"; label: string };

/**
 * Personal records a new working set sets against earlier sets of the same exercise.
 * Warm-ups never count. The first ever set isn't a PR (nothing to beat).
 */
export function detectPRs(previous: WorkoutSet[], set: WorkoutSet): PR[] {
  if (set.isWarmup) return [];
  const prior = previous.filter((s) => !s.isWarmup && s.id !== set.id);
  if (prior.length === 0) return [];
  const prs: PR[] = [];
  const w = set.weightKg ?? 0;

  if (w > 0) {
    const bestWeight = Math.max(...prior.map((s) => s.weightKg ?? 0));
    if (w > bestWeight)
      prs.push({ kind: "weight", label: `Heaviest ever: ${w} kg` });
    const best1rm = Math.max(
      ...prior.map((s) => e1rm(s.weightKg ?? 0, s.reps)),
    );
    const mine = e1rm(w, set.reps);
    if (set.reps <= 12 && mine > best1rm)
      prs.push({ kind: "e1rm", label: `Best estimated 1RM: ${mine} kg` });
  } else {
    const bestReps = Math.max(
      ...prior.filter((s) => !s.weightKg).map((s) => s.reps),
      0,
    );
    if (bestReps > 0 && set.reps > bestReps)
      prs.push({ kind: "reps", label: `Most reps ever: ${set.reps}` });
  }
  return prs;
}

/** Volume = sum of weight x reps over working sets. */
export function volumeKg(sets: WorkoutSet[]): number {
  return Math.round(
    sets
      .filter((s) => !s.isWarmup)
      .reduce((t, s) => t + (s.weightKg ?? 0) * s.reps, 0),
  );
}
