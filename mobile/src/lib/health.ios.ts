import {
  CategoryValueSleepAnalysis,
  isHealthDataAvailable,
  queryCategorySamples,
  queryQuantitySamples,
  queryStatisticsCollectionForQuantity,
  requestAuthorization,
} from '@kingstinct/react-native-healthkit';

import { addDays, localDay, round } from './day';
import { mergeIntervals, type Interval } from './intervals';
import type { DaySummary } from './types';

/** Apple Health: steps, sleep and weight per day, read on the phone and sent to the server. */
export const healthAvailable = () => isHealthDataAvailable();

export async function requestHealthAccess() {
  return requestAuthorization({
    toRead: [
      'HKQuantityTypeIdentifierStepCount',
      'HKQuantityTypeIdentifierBodyMass',
      'HKCategoryTypeIdentifierSleepAnalysis',
    ],
  });
}

const ASLEEP = new Set<number>([
  CategoryValueSleepAnalysis.asleepUnspecified,
  CategoryValueSleepAnalysis.asleepCore,
  CategoryValueSleepAnalysis.asleepDeep,
  CategoryValueSleepAnalysis.asleepREM,
]);

export async function readHealthDays(days = 14): Promise<DaySummary[]> {
  const today = localDay();
  const first = addDays(today, -(days - 1));
  const [y, m, d] = first.split('-').map(Number);
  const startDate = new Date(y, m - 1, d);
  const endDate = new Date();
  const out = new Map<string, DaySummary>();
  const at = (day: string) => {
    let s = out.get(day);
    if (!s) out.set(day, (s = { day }));
    return s;
  };

  // Steps: HealthKit's own daily sums already remove iPhone + Watch double counting.
  const steps = await queryStatisticsCollectionForQuantity(
    'HKQuantityTypeIdentifierStepCount',
    ['cumulativeSum'],
    startDate,
    { day: 1 },
    { filter: { date: { startDate, endDate } }, unit: 'count' },
  );
  for (const s of steps) {
    if (s.startDate && s.sumQuantity) at(localDay(s.startDate)).steps = Math.round(s.sumQuantity.quantity);
  }

  // Sleep: merge overlapping asleep samples from every source, count it on the day you woke up.
  const sleep = await queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', {
    limit: 0,
    filter: { date: { startDate: new Date(startDate.getTime() - 12 * 3600_000), endDate } },
  });
  const byWakeDay = new Map<string, Interval[]>();
  for (const s of sleep) {
    if (!ASLEEP.has(s.value)) continue;
    const day = localDay(s.endDate);
    if (day < first) continue;
    const list = byWakeDay.get(day) ?? [];
    list.push([s.startDate.getTime(), s.endDate.getTime()]);
    byWakeDay.set(day, list);
  }
  for (const [day, list] of byWakeDay) {
    const ms = mergeIntervals(list).reduce((t, [a, b]) => t + (b - a), 0);
    if (ms > 0) at(day).sleepH = round(ms / 3600_000, 1);
  }

  // Weight: the last reading of each day.
  const weights = await queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', {
    limit: 0,
    unit: 'kg',
    ascending: true,
    filter: { date: { startDate, endDate } },
  });
  for (const w of weights) at(localDay(w.startDate)).weightKg = round(w.quantity, 1);

  return [...out.values()].sort((a, b) => a.day.localeCompare(b.day));
}
