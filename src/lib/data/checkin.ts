import "server-only";
import { getStore } from "@/lib/storage";
import type { CheckIn } from "@/lib/storage/types";
import { addDays } from "@/lib/dates";
import { sum } from "@/lib/nutrition/totals";
import { weeklyCheckIn, type CheckInInput } from "@/lib/nutrition/checkin";
import { getWeights } from "./body";
import { getFoodLogsBetween } from "./food";
import { getActiveGoal, getProfile } from "./profile";

const avg = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;

/** Inputs for a check-in covering the 7 days that end on `end`, against the 7 before. */
export async function getCheckInInput(end: string) {
  const [goal, profile, weights, logs] = await Promise.all([
    getActiveGoal(end),
    getProfile(),
    getWeights(),
    getFoodLogsBetween(addDays(end, -6), end),
  ]);
  if (!goal) return null;
  const inRange = (from: string, to: string) =>
    weights
      .filter((w) => w.measuredOn >= from && w.measuredOn <= to)
      .map((w) => w.weightKg!);
  const thisWeek = inRange(addDays(end, -6), end);
  const lastWeek = inRange(addDays(end, -13), addDays(end, -7));
  const byDay = new Map<string, typeof logs>();
  for (const l of logs)
    byDay.set(l.loggedOn, [...(byDay.get(l.loggedOn) ?? []), l]);
  const dayKcal = [...byDay.values()].map((ls) => sum(ls).kcal);
  const input: CheckInInput = {
    avgWeightKg: avg(thisWeek),
    prevAvgWeightKg: avg(lastWeek),
    weighIns: thisWeek.length,
    prevWeighIns: lastWeek.length,
    avgKcal: avg(dayKcal),
    loggedDays: dayKcal.length,
    goal: {
      type: goal.type,
      rateKgPerWeek: goal.rateKgPerWeek,
      kcalTarget: goal.kcalTarget,
    },
    sex: profile?.sex ?? null,
  };
  return { goal, input, result: weeklyCheckIn(input) };
}

export async function getCheckIns(): Promise<CheckIn[]> {
  return (await getStore().list("checkIns")).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1,
  );
}
