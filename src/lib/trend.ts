import { addDays } from "@/lib/dates";

export type DayValue = { day: string; value: number };

/**
 * Trailing moving average over calendar days (not over entries): each point averages the
 * values from the `windowDays` days ending on that day, skipping days with no entry.
 * Input must be sorted by day.
 */
export function movingAverage(
  points: DayValue[],
  windowDays: number,
): (DayValue & { avg: number })[] {
  return points.map((p) => {
    const from = addDays(p.day, -(windowDays - 1));
    const inWindow = points.filter((q) => q.day >= from && q.day <= p.day);
    const avg = inWindow.reduce((s, q) => s + q.value, 0) / inWindow.length;
    return { ...p, avg: Math.round(avg * 100) / 100 };
  });
}
