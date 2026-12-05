import "server-only";
import { getStore } from "@/lib/storage";
import { lastNDays } from "@/lib/dates";
import { sum } from "@/lib/nutrition/totals";
import type { DayInput } from "@/lib/habits/score";
import { getFoodLogsBetween } from "./food";
import { getActiveGoal } from "./profile";
import { getWorkouts } from "./training";

/** Score inputs for the `n` days ending on `end`, keyed by day. */
export async function getDayInputs(
  end: string,
  n: number,
): Promise<Map<string, DayInput>> {
  const days = lastNDays(end, n);
  const from = days[0];
  const [habits, logs, workouts, goal] = await Promise.all([
    getStore().list("habitLogs"),
    getFoodLogsBetween(from, end),
    getWorkouts(),
    getActiveGoal(end),
  ]);
  const out = new Map<string, DayInput>();
  for (const day of days) {
    const h = habits.find((x) => x.loggedOn === day);
    const ls = logs.filter((l) => l.loggedOn === day);
    const t = ls.length ? sum(ls) : null;
    out.set(day, {
      day,
      kcal: t?.kcal ?? null,
      proteinG: t?.proteinG ?? null,
      kcalTarget: goal?.kcalTarget ?? null,
      proteinTarget: goal?.proteinG ?? null,
      sleepH: h?.sleepH ?? null,
      steps: h?.steps ?? null,
      waterMl: h?.waterMl ?? null,
      mood: h?.mood ?? null,
      trained: workouts.some(
        (w) => w.startedAt.slice(0, 10) === day && w.endedAt !== null,
      ),
    });
  }
  return out;
}
