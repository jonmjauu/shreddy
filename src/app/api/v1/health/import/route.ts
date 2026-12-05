import { revalidatePath } from "next/cache";
import { api, body, preflight } from "@/lib/api/handler";
import type { DaySummary } from "@/lib/import/parsers";
import { importDaySummaries } from "@/lib/services/health";

/** POST { source: "apple-health", days: [{ day, steps?, sleepH?, weightKg? }] } from HealthKit. */
export const POST = api(async (request) => {
  const b = await body<{ source?: unknown; days?: unknown }>(request);
  const res = await importDaySummaries(
    String(b.source ?? ""),
    b.days as DaySummary[],
  );
  revalidatePath("/", "layout");
  return res;
});
export const OPTIONS = preflight;
