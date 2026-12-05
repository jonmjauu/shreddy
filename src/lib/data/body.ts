import "server-only";
import { getStore } from "@/lib/storage";
import type { BodyMetric, HabitLog } from "@/lib/storage/types";
import { lastNDays } from "@/lib/dates";
import { movingAverage } from "@/lib/trend";

export async function getWeights(): Promise<BodyMetric[]> {
  const rows = await getStore().list("bodyMetrics");
  return rows
    .filter((r) => r.weightKg !== null)
    .sort((a, b) => (a.measuredOn < b.measuredOn ? -1 : 1));
}

export async function getLatestWeightKg(): Promise<number | null> {
  return (await getWeights()).at(-1)?.weightKg ?? null;
}

/** Weight series with a 7-day moving average, one point per day that has a weigh-in, within the last `days`. */
export async function getWeightTrend(end: string, days: number) {
  const window = new Set(lastNDays(end, days));
  const all = await getWeights();
  const avg = movingAverage(
    all.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    7,
  );
  return avg.filter((p) => window.has(p.day));
}

export async function getHabit(day: string): Promise<HabitLog | null> {
  return (await getStore().list("habitLogs", { loggedOn: day }))[0] ?? null;
}
