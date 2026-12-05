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

export type WeekSummary = {
  week: string;
  avg: number;
  count: number;
  change: number | null;
};

/** Groups daily values by ISO week (Monday start) with the average and change vs the previous week. */
export function weeklyAverages(
  points: DayValue[],
  weekOf: (day: string) => string,
): WeekSummary[] {
  const groups = new Map<string, number[]>();
  for (const p of points) {
    const w = weekOf(p.day);
    groups.set(w, [...(groups.get(w) ?? []), p.value]);
  }
  const weeks = [...groups.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  return weeks.map(([week, vals], i) => {
    const avg =
      Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100;
    const prev = i > 0 ? weeks[i - 1][1] : null;
    const prevAvg = prev ? prev.reduce((s, v) => s + v, 0) / prev.length : null;
    return {
      week,
      avg,
      count: vals.length,
      change: prevAvg === null ? null : Math.round((avg - prevAvg) * 100) / 100,
    };
  });
}
