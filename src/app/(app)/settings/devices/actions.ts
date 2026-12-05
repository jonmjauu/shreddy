"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { isDay } from "@/lib/dates";
import { newId, requireSession } from "@/lib/server-action";
import type { DaySummary } from "@/lib/import/parsers";

const SOURCES = ["apple-health", "google-fit", "garmin", "csv"] as const;

/**
 * Saves daily numbers from a wearable export. Steps and sleep go to the habit log, weight to
 * body metrics. Water and mood (logged in the app) are never touched.
 */
export async function importDaySummaries(
  source: string,
  days: DaySummary[],
): Promise<{ days: number; weights: number }> {
  await requireSession();
  if (!SOURCES.includes(source as (typeof SOURCES)[number]))
    throw new Error("Unknown source");
  if (!Array.isArray(days) || days.length > 5000)
    throw new Error("Too many days");
  const ok = (n: unknown, max: number) =>
    typeof n === "number" && Number.isFinite(n) && n > 0 && n <= max ? n : null;

  const store = getStore();
  const [habits, metrics] = await Promise.all([
    store.list("habitLogs"),
    store.list("bodyMetrics"),
  ]);
  let dayCount = 0;
  let weights = 0;
  for (const d of days) {
    if (!d || !isDay(d.day)) continue;
    const steps = ok(d.steps, 200_000);
    const sleepH = ok(d.sleepH, 24);
    const weightKg = ok(d.weightKg, 500);
    if (steps !== null || sleepH !== null) {
      const h = habits.find((x) => x.loggedOn === d.day);
      await store.put("habitLogs", {
        id: h?.id ?? newId(),
        loggedOn: d.day,
        waterMl: h?.waterMl ?? null,
        mood: h?.mood ?? null,
        steps: steps !== null ? Math.round(steps) : (h?.steps ?? null),
        sleepH: sleepH ?? h?.sleepH ?? null,
        source,
      });
      dayCount++;
    }
    if (weightKg !== null) {
      const m = metrics.find((x) => x.measuredOn === d.day);
      await store.put("bodyMetrics", {
        id: m?.id ?? newId(),
        measuredOn: d.day,
        weightKg: Math.round(weightKg * 10) / 10,
        bodyFatPct: m?.bodyFatPct ?? null,
        waistCm: m?.waistCm ?? null,
      });
      weights++;
    }
  }
  revalidatePath("/", "layout");
  return { days: dayCount, weights };
}
