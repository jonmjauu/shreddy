import { ApiError } from "@/lib/api/auth";
import { api, preflight } from "@/lib/api/handler";
import { getWorkoutView } from "@/lib/services/training";
import { swapOptions } from "@/lib/training/progression";

/** The workout screen: exercises in order with sets, last time, today's suggestion and swaps. */
export const GET = api<{ id: string }>(async (_request, { id }) => {
  const v = await getWorkoutView(id);
  if (!v) throw new ApiError(404, "Workout not found");
  return {
    workout: v.workout,
    program: v.program ? { name: v.program.name, ...v.position } : null,
    exercises: v.ids.map((exerciseId) => {
      const ex = v.exMap.get(exerciseId);
      const sets = v.sets.filter((s) => s.exerciseId === exerciseId);
      return {
        exercise: ex ?? null,
        sets,
        lastTime: v.lastSessions.get(exerciseId) ?? [],
        suggestion: v.suggestions.get(exerciseId) ?? null,
        swaps:
          ex && sets.length === 0 && v.workout.endedAt === null
            ? {
                equipment: swapOptions(ex, v.others, "equipment", 4),
                injury: swapOptions(ex, v.others, "injury", 4),
              }
            : null,
      };
    }),
  };
});
export const OPTIONS = preflight;
