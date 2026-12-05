import "server-only";
import { getFoodLogs } from "./food";
import { getActiveGoal } from "./profile";
import { sum, type Macros } from "@/lib/nutrition/totals";

/** What's left of today's targets (negative = over), or null without a goal. */
export async function getRemaining(day: string): Promise<{
  remaining: Macros | null;
  goalType: "lose" | "maintain" | "gain" | null;
}> {
  const [goal, logs] = await Promise.all([
    getActiveGoal(day),
    getFoodLogs(day),
  ]);
  if (!goal) return { remaining: null, goalType: null };
  const t = sum(logs);
  return {
    goalType: goal.type,
    remaining: {
      kcal: goal.kcalTarget - t.kcal,
      proteinG: goal.proteinG - t.proteinG,
      carbsG: goal.carbsG - t.carbsG,
      fatG: goal.fatG - t.fatG,
    },
  };
}
