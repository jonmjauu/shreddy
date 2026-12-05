import { api, preflight } from "@/lib/api/handler";
import {
  getActiveEnrollment,
  getRoutines,
  getWorkoutSets,
  getWorkouts,
} from "@/lib/data/training";
import { getProgram, programPosition } from "@/lib/training/programs";
import { volumeKg } from "@/lib/training/stats";

/** Routines, program, the running workout and the last 10 finished ones. */
export const GET = api(async () => {
  const [workouts, routines, enrollment] = await Promise.all([
    getWorkouts(),
    getRoutines(),
    getActiveEnrollment(),
  ]);
  const program = enrollment ? getProgram(enrollment.programId) : undefined;
  const history = await Promise.all(
    workouts
      .filter((w) => w.endedAt !== null)
      .slice(0, 10)
      .map(async (w) => {
        const sets = await getWorkoutSets(w.id);
        return { ...w, setCount: sets.length, volumeKg: volumeKg(sets) };
      }),
  );
  return {
    activeWorkout: workouts.find((w) => w.endedAt === null) ?? null,
    routines,
    program:
      program && enrollment
        ? {
            id: program.id,
            name: program.name,
            ...programPosition(program, enrollment.completedSessions),
            routineIds: enrollment.routineIds,
            nextRoutineId: enrollment.routineIds[enrollment.nextDay] ?? null,
          }
        : null,
    history,
  };
});
export const OPTIONS = preflight;
