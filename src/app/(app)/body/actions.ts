"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { isDay, todayISO } from "@/lib/dates";
import { newId, num, requireSession, str } from "@/lib/server-action";

export type FormState = { error?: string; ok?: boolean };

export async function logWeight(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSession();
  try {
    const day = str(formData, "day") ?? todayISO();
    if (!isDay(day) || day > todayISO())
      return { error: "Pick today or an earlier day." };
    const weightKg = num(formData, "weightKg", { min: 30, max: 300 });
    if (weightKg === null) return { error: "Enter your weight." };
    const waistCm = num(formData, "waistCm", { min: 40, max: 200 });

    const store = getStore();
    const existing = (await store.list("bodyMetrics", { measuredOn: day }))[0];
    await store.put("bodyMetrics", {
      id: existing?.id ?? newId(),
      measuredOn: day,
      weightKg,
      bodyFatPct: existing?.bodyFatPct ?? null,
      waistCm: waistCm ?? existing?.waistCm ?? null,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save" };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteWeight(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (id) await getStore().remove("bodyMetrics", id);
  revalidatePath("/", "layout");
}

/** Adds (or with a negative amount, removes) water for today. */
export async function addWater(formData: FormData) {
  await requireSession();
  const ml = num(formData, "ml", { min: -2000, max: 2000 }) ?? 0;
  const day = todayISO();
  const store = getStore();
  const existing = (await store.list("habitLogs", { loggedOn: day }))[0];
  await store.put("habitLogs", {
    id: existing?.id ?? newId(),
    loggedOn: day,
    waterMl: Math.max(0, (existing?.waterMl ?? 0) + ml),
    sleepH: existing?.sleepH ?? null,
    steps: existing?.steps ?? null,
    mood: existing?.mood ?? null,
    source: existing?.source ?? "manual",
  });
  revalidatePath("/", "layout");
}
