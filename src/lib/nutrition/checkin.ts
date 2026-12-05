/**
 * Weekly check-in: compares the real weight trend with the goal rate and suggests a new daily
 * calorie target. Works backwards from what actually happened:
 *   real TDEE ≈ average intake − (weekly weight change × 7700 / 7)
 *   new target = real TDEE + (goal rate × 7700 / 7)
 * Changes are capped at ±250 kcal a week so one noisy week can't swing targets wildly.
 */
import { MIN_KCAL, type GoalType, type Sex } from "./targets";

const KCAL_PER_KG = 7700;
export const MAX_WEEKLY_CHANGE = 250;

export type CheckInInput = {
  /** Average weight over the last 7 days and the 7 before, with the number of weigh-ins in each. */
  avgWeightKg: number | null;
  prevAvgWeightKg: number | null;
  weighIns: number;
  prevWeighIns: number;
  /** Average daily intake over days with food logged in the last 7 days. */
  avgKcal: number | null;
  loggedDays: number;
  goal: { type: GoalType; rateKgPerWeek: number | null; kcalTarget: number };
  sex: Sex | null;
};

export type CheckInResult = {
  status: "adjust" | "on-track" | "need-data";
  changeKgPerWeek: number | null;
  desiredKgPerWeek: number;
  estimatedTdee: number | null;
  newKcalTarget: number;
  note: string;
};

export function desiredRate(goal: CheckInInput["goal"]): number {
  const r = Math.abs(goal.rateKgPerWeek ?? 0.5);
  return goal.type === "lose" ? -r : goal.type === "gain" ? r : 0;
}

export function weeklyCheckIn(input: CheckInInput): CheckInResult {
  const desired = desiredRate(input.goal);
  const old = input.goal.kcalTarget;
  if (
    input.avgWeightKg === null ||
    input.prevAvgWeightKg === null ||
    input.weighIns < 3 ||
    input.prevWeighIns < 3 ||
    input.avgKcal === null ||
    input.loggedDays < 4
  )
    return {
      status: "need-data",
      changeKgPerWeek: null,
      desiredKgPerWeek: desired,
      estimatedTdee: null,
      newKcalTarget: old,
      note: "Weigh in at least 3 times a week for two weeks and log food on 4+ days, then the check-in can adjust your targets.",
    };

  const change =
    Math.round((input.avgWeightKg - input.prevAvgWeightKg) * 100) / 100;
  const tdee = input.avgKcal - (change * KCAL_PER_KG) / 7;
  const ideal = tdee + (desired * KCAL_PER_KG) / 7;
  let next = Math.max(
    old - MAX_WEEKLY_CHANGE,
    Math.min(old + MAX_WEEKLY_CHANGE, ideal),
  );
  next = Math.max(next, MIN_KCAL[input.sex ?? "female"]);
  next = Math.round(next / 10) * 10;

  const offTarget = Math.abs(input.avgKcal - old) / old > 0.15;
  const adherence = offTarget
    ? ` You ate ${Math.round(input.avgKcal)} kcal a day on average against a ${old} kcal target, so sticking closer to it matters more than a new number.`
    : "";
  const dir = (kg: number) =>
    kg === 0
      ? "held steady"
      : `${kg < 0 ? "lost" : "gained"} ${Math.abs(kg).toFixed(2)} kg`;

  if (Math.abs(next - old) < 50)
    return {
      status: "on-track",
      changeKgPerWeek: change,
      desiredKgPerWeek: desired,
      estimatedTdee: Math.round(tdee),
      newKcalTarget: old,
      note: `You ${dir(change)} this week, close to the plan. Keep ${old} kcal.${adherence}`,
    };
  return {
    status: "adjust",
    changeKgPerWeek: change,
    desiredKgPerWeek: desired,
    estimatedTdee: Math.round(tdee),
    newKcalTarget: next,
    note: `You ${dir(change)} this week against a goal of ${desired === 0 ? "holding steady" : `${Math.abs(desired)} kg ${desired < 0 ? "down" : "up"}`}. Suggested target: ${next} kcal (${next > old ? "+" : ""}${next - old}).${adherence}`,
  };
}

/** Macros for a new calorie target: keep protein grams, fat 25 % of calories, carbs fill the rest. */
export function macrosForKcal(kcal: number, proteinG: number) {
  const fatG = Math.round((kcal * 0.25) / 9);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { kcal, proteinG, fatG, carbsG };
}
