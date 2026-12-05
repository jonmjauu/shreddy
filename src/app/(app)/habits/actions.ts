"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { isDay, todayISO } from "@/lib/dates";
import { newId, num, requireSession, str } from "@/lib/server-action";

/** Saves sleep, steps and mood for a day (today by default); blank fields keep their value. */
export async function saveHabits(formData: FormData) {
  await requireSession();
  const day = str(formData, "day") ?? todayISO();
  if (!isDay(day)) throw new Error("Invalid day");
  const store = getStore();
  const existing = (await store.list("habitLogs", { loggedOn: day }))[0];
  await store.put("habitLogs", {
    id: existing?.id ?? newId(),
    loggedOn: day,
    waterMl: existing?.waterMl ?? null,
    sleepH:
      num(formData, "sleepH", { min: 0, max: 24 }) ?? existing?.sleepH ?? null,
    steps:
      num(formData, "steps", { min: 0, max: 200000 }) ??
      existing?.steps ??
      null,
    mood: num(formData, "mood", { min: 1, max: 5 }) ?? existing?.mood ?? null,
    source: existing?.source ?? "manual",
  });
  revalidatePath("/", "layout");
}
