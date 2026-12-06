"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/server-action";
import type { DaySummary } from "@/lib/import/parsers";
import * as health from "@/lib/services/health";

export async function importDaySummaries(source: string, days: DaySummary[]) {
  await requireSession();
  const res = await health.importDaySummaries(source, days);
  revalidatePath("/", "layout");
  return res;
}
