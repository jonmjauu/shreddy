"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { todayISO, weekStart } from "@/lib/dates";
import { getCheckInInput } from "@/lib/data/checkin";
import { macrosForKcal } from "@/lib/nutrition/checkin";
import { newId, nowISO, requireSession } from "@/lib/server-action";

/** Records this week's check-in; with "apply", starts a new goal at the suggested calories. */
export async function saveCheckIn(formData: FormData) {
  await requireSession();
  const today = todayISO();
  const data = await getCheckInInput(today);
  if (!data) throw new Error("Set a goal first");
  const { goal, input, result } = data;
  const apply =
    formData.get("decision") === "apply" &&
    result.status === "adjust" &&
    result.newKcalTarget !== goal.kcalTarget;
  const store = getStore();
  const week = weekStart(today);
  const existing = (await store.list("checkIns", { weekStart: week }))[0];
  await store.put("checkIns", {
    id: existing?.id ?? newId(),
    weekStart: week,
    avgWeightKg: input.avgWeightKg && Math.round(input.avgWeightKg * 10) / 10,
    prevAvgWeightKg:
      input.prevAvgWeightKg && Math.round(input.prevAvgWeightKg * 10) / 10,
    avgKcal: input.avgKcal && Math.round(input.avgKcal),
    loggedDays: input.loggedDays,
    oldKcalTarget: goal.kcalTarget,
    newKcalTarget: apply ? result.newKcalTarget : goal.kcalTarget,
    applied: apply,
    note: result.note,
    createdAt: nowISO(),
  });
  if (apply) {
    const m = macrosForKcal(result.newKcalTarget, goal.proteinG);
    await store.put("goals", {
      ...goal,
      id: newId(),
      kcalTarget: m.kcal,
      proteinG: m.proteinG,
      carbsG: m.carbsG,
      fatG: m.fatG,
      startsOn: today,
      createdAt: nowISO(),
    });
  }
  revalidatePath("/", "layout");
}
