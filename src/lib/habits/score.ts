/**
 * Daily check-in score (0–100) and habit streaks. Each part is a simple yes/no so the score
 * is easy to read: "you got 70 because you missed sleep and steps".
 */
import { addDays } from "@/lib/dates";

export const HABIT_TARGETS = {
  sleepH: 7,
  steps: 8000,
  waterMl: 2500,
};

export type DayInput = {
  day: string;
  kcal: number | null;
  proteinG: number | null;
  kcalTarget: number | null;
  proteinTarget: number | null;
  sleepH: number | null;
  steps: number | null;
  waterMl: number | null;
  mood: number | null;
  trained: boolean;
};

export type ScorePart = {
  key:
    "calories" | "protein" | "sleep" | "steps" | "water" | "training" | "mood";
  label: string;
  points: number;
  max: number;
};

const WEIGHTS: Record<ScorePart["key"], number> = {
  calories: 20,
  protein: 20,
  sleep: 15,
  steps: 15,
  water: 10,
  training: 10,
  mood: 10,
};

export function dailyScore(d: DayInput): { score: number; parts: ScorePart[] } {
  const hit: Record<ScorePart["key"], boolean> = {
    calories:
      d.kcal !== null &&
      d.kcal > 0 &&
      (d.kcalTarget
        ? Math.abs(d.kcal - d.kcalTarget) / d.kcalTarget <= 0.1
        : true),
    protein:
      d.proteinG !== null &&
      (d.proteinTarget ? d.proteinG >= d.proteinTarget * 0.9 : d.proteinG > 0),
    sleep: (d.sleepH ?? 0) >= HABIT_TARGETS.sleepH,
    steps: (d.steps ?? 0) >= HABIT_TARGETS.steps,
    water: (d.waterMl ?? 0) >= HABIT_TARGETS.waterMl,
    // Training counts on days you train or walk a lot (active recovery).
    training: d.trained || (d.steps ?? 0) >= HABIT_TARGETS.steps * 1.25,
    mood: d.mood !== null,
  };
  const labels: Record<ScorePart["key"], string> = {
    calories: d.kcalTarget ? "Calories within 10 % of target" : "Food logged",
    protein: d.proteinTarget
      ? "Protein at least 90 % of target"
      : "Protein logged",
    sleep: `Slept ${HABIT_TARGETS.sleepH}+ hours`,
    steps: `${HABIT_TARGETS.steps.toLocaleString("en-GB")}+ steps`,
    water: `${HABIT_TARGETS.waterMl / 1000} L water`,
    training: "Trained (or a very active day)",
    mood: "Mood checked in",
  };
  const parts = (Object.keys(WEIGHTS) as ScorePart["key"][]).map((key) => ({
    key,
    label: labels[key],
    max: WEIGHTS[key],
    points: hit[key] ? WEIGHTS[key] : 0,
  }));
  return { score: parts.reduce((t, p) => t + p.points, 0), parts };
}

/**
 * Current streak: consecutive days up to `today` where `ok` holds. Today counts if it's already
 * done; an unfinished today doesn't break the streak.
 */
export function streak(
  days: Map<string, DayInput>,
  today: string,
  ok: (d: DayInput) => boolean,
): number {
  let n = 0;
  let day = today;
  const t = days.get(today);
  if (!t || !ok(t)) day = addDays(today, -1);
  for (;;) {
    const d = days.get(day);
    if (!d || !ok(d)) return n;
    n += 1;
    day = addDays(day, -1);
  }
}

export const STREAKS: {
  key: string;
  label: string;
  ok: (d: DayInput) => boolean;
}[] = [
  { key: "log", label: "Food logged", ok: (d) => (d.kcal ?? 0) > 0 },
  {
    key: "sleep",
    label: "Good sleep",
    ok: (d) => (d.sleepH ?? 0) >= HABIT_TARGETS.sleepH,
  },
  {
    key: "steps",
    label: "Steps goal",
    ok: (d) => (d.steps ?? 0) >= HABIT_TARGETS.steps,
  },
  {
    key: "water",
    label: "Water goal",
    ok: (d) => (d.waterMl ?? 0) >= HABIT_TARGETS.waterMl,
  },
  { key: "mood", label: "Mood check-in", ok: (d) => d.mood !== null },
];

export function scoreColor(score: number) {
  return score >= 80 ? "bg-brand" : score >= 50 ? "bg-amber-400" : "bg-red-400";
}
