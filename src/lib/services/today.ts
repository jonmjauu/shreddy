import "server-only";
import { addDays, todayISO } from "@/lib/dates";
import { getWeights, getHabit } from "@/lib/data/body";
import { getFoodLogs } from "@/lib/data/food";
import { getDayInputs } from "@/lib/data/habits";
import { getExpiringSoon } from "@/lib/data/pantry";
import { getActiveGoal, getProfile } from "@/lib/data/profile";
import {
  getActiveEnrollment,
  getActiveWorkout,
  getRoutines,
} from "@/lib/data/training";
import { dailyScore } from "@/lib/habits/score";
import { sum } from "@/lib/nutrition/totals";
import { getProgram, programPosition } from "@/lib/training/programs";
import { movingAverage } from "@/lib/trend";

/** The Today screen in one call (used by the app). */
export async function getTodaySummary(day = todayISO()) {
  const [
    profile,
    goal,
    logs,
    weights,
    habit,
    active,
    enrollment,
    routines,
    expiring,
    inputs,
  ] = await Promise.all([
    getProfile(),
    getActiveGoal(day),
    getFoodLogs(day),
    getWeights(),
    getHabit(day),
    getActiveWorkout(),
    getActiveEnrollment(),
    getRoutines(),
    getExpiringSoon(day),
    getDayInputs(day, 1),
  ]);
  const totals = sum(logs);
  const trend = movingAverage(
    weights.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    7,
  );
  const latest = trend.at(-1) ?? null;
  const weekAgo = [...trend].reverse().find((p) => p.day <= addDays(day, -7));
  const program = enrollment ? getProgram(enrollment.programId) : undefined;
  const next = enrollment
    ? routines.find((r) => r.id === enrollment.routineIds[enrollment.nextDay])
    : undefined;
  const score = dailyScore(inputs.get(day)!);
  return {
    day,
    profile: profile && {
      displayName: profile.displayName,
      unitPref: profile.unitPref,
    },
    goal,
    totals,
    remaining: goal
      ? {
          kcal: goal.kcalTarget - totals.kcal,
          proteinG: goal.proteinG - totals.proteinG,
          carbsG: goal.carbsG - totals.carbsG,
          fatG: goal.fatG - totals.fatG,
        }
      : null,
    logs,
    habit,
    score,
    weight: latest && {
      day: latest.day,
      kg: latest.value,
      avg7: latest.avg,
      weekChange: weekAgo
        ? Math.round((latest.avg - weekAgo.avg) * 100) / 100
        : null,
    },
    activeWorkout: active,
    program:
      program && enrollment
        ? {
            name: program.name,
            ...programPosition(program, enrollment.completedSessions),
            nextRoutineId: next?.id ?? null,
            nextName: next?.name.split(": ").at(-1) ?? null,
          }
        : null,
    expiringSoon: expiring.map((p) => ({
      name: p.name,
      expiresOn: p.expiresOn,
    })),
  };
}
