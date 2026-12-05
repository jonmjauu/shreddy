"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { getActiveGoal, getProfile, PROFILE_ID } from "@/lib/data/profile";
import { ageOn, isDay, todayISO } from "@/lib/dates";
import { computeTargets } from "@/lib/nutrition/targets";
import {
  newId,
  nowISO,
  num,
  oneOf,
  requireSession,
  str,
} from "@/lib/server-action";
import type { ActivityLevel, GoalType, Sex } from "@/lib/storage/types";

const SEXES = ["male", "female"] as const satisfies readonly Sex[];
const ACTIVITY = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
] as const satisfies readonly ActivityLevel[];
const GOALS = [
  "lose",
  "maintain",
  "gain",
] as const satisfies readonly GoalType[];

export type OnboardingState = { error?: string };

export async function saveOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  await requireSession();
  const store = getStore();
  const today = todayISO();

  try {
    const sex = oneOf(formData, "sex", SEXES);
    const birthDate = str(formData, "birthDate");
    const heightCm = num(formData, "heightCm", { min: 100, max: 250 });
    const weightKg = num(formData, "weightKg", { min: 30, max: 300 });
    const activityLevel = oneOf(formData, "activityLevel", ACTIVITY);
    const goal = oneOf(formData, "goal", GOALS);
    const rateKgPerWeek = num(formData, "rateKgPerWeek", { min: 0, max: 1 });
    const targetWeightKg = num(formData, "targetWeightKg", {
      min: 30,
      max: 300,
    });

    if (
      !sex ||
      !birthDate ||
      !isDay(birthDate) ||
      !heightCm ||
      !weightKg ||
      !activityLevel ||
      !goal
    ) {
      return { error: "Please fill in every field marked as required." };
    }
    const ageYears = ageOn(birthDate, today);
    if (ageYears < 16 || ageYears > 100)
      return { error: "Shreddy's targets are made for ages 16 to 100." };

    const existing = await getProfile();
    await store.put("profiles", {
      id: PROFILE_ID,
      displayName: str(formData, "displayName"),
      sex,
      birthDate,
      heightCm,
      activityLevel,
      unitPref: existing?.unitPref ?? "metric",
      createdAt: existing?.createdAt ?? nowISO(),
    });

    const t = computeTargets({
      sex,
      ageYears,
      heightCm,
      weightKg,
      activityLevel,
      goal,
      rateKgPerWeek: rateKgPerWeek ?? 0.5,
    });
    // One goal per start day: editing today's goal replaces it, a later edit starts a new one (keeps history).
    const current = await getActiveGoal(today);
    await store.put("goals", {
      id: current?.startsOn === today ? current.id : newId(),
      type: goal,
      targetWeightKg,
      rateKgPerWeek: goal === "maintain" ? null : (rateKgPerWeek ?? 0.5),
      kcalTarget: t.kcal,
      proteinG: t.proteinG,
      carbsG: t.carbsG,
      fatG: t.fatG,
      startsOn: today,
      createdAt: nowISO(),
    });

    const todays = (await store.list("bodyMetrics", { measuredOn: today }))[0];
    await store.put("bodyMetrics", {
      id: todays?.id ?? newId(),
      measuredOn: today,
      weightKg,
      bodyFatPct: todays?.bodyFatPct ?? null,
      waistCm: todays?.waistCm ?? null,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save" };
  }

  revalidatePath("/", "layout");
  redirect("/");
}
