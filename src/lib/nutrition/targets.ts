/**
 * Daily calorie and macro targets.
 * BMR: Mifflin-St Jeor. TDEE = BMR x activity multiplier.
 * 1 kg of body weight change is treated as ~7700 kcal.
 */

export type Sex = "male" | "female";
export type ActivityLevel =
  "sedentary" | "light" | "moderate" | "active" | "very_active";
export type GoalType = "lose" | "maintain" | "gain";

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const KCAL_PER_KG = 7700;
/** Never recommend fewer calories than this, whatever the goal. */
export const MIN_KCAL: Record<Sex, number> = { male: 1500, female: 1200 };

export type TargetInput = {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  /** Desired change per week in kg, positive number. Ignored for "maintain". */
  rateKgPerWeek?: number;
};

export type Targets = {
  bmr: number;
  tdee: number;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
};

export function bmrMifflinStJeor({
  sex,
  ageYears,
  heightCm,
  weightKg,
}: Pick<TargetInput, "sex" | "ageYears" | "heightCm" | "weightKg">): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return sex === "male" ? base + 5 : base - 161;
}

export function computeTargets(input: TargetInput): Targets {
  const bmr = bmrMifflinStJeor(input);
  const tdee = bmr * ACTIVITY_MULTIPLIERS[input.activityLevel];

  const rate =
    input.goal === "maintain" ? 0 : Math.abs(input.rateKgPerWeek ?? 0.5);
  const dailyDelta = (rate * KCAL_PER_KG) / 7;
  let kcal =
    input.goal === "lose"
      ? tdee - dailyDelta
      : input.goal === "gain"
        ? tdee + dailyDelta
        : tdee;
  kcal = Math.max(kcal, MIN_KCAL[input.sex]);

  // Protein 2.0 g/kg when cutting (protects muscle), 1.8 g/kg otherwise. Fat 25% of kcal. Carbs fill the rest.
  const proteinG = input.weightKg * (input.goal === "lose" ? 2.0 : 1.8);
  const fatG = (kcal * 0.25) / 9;
  const carbsG = Math.max(0, (kcal - proteinG * 4 - fatG * 9) / 4);

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    kcal: Math.round(kcal),
    proteinG: Math.round(proteinG),
    fatG: Math.round(fatG),
    carbsG: Math.round(carbsG),
  };
}
