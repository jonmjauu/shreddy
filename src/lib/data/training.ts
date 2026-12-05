import "server-only";
import { getStore } from "@/lib/storage";
import type {
  Exercise,
  ProgramEnrollment,
  Routine,
  RoutineExercise,
  Workout,
  WorkoutSet,
} from "@/lib/storage/types";
import { LIBRARY } from "@/lib/training/library";

export async function getExercises(): Promise<Exercise[]> {
  const custom = await getStore().list("exercises");
  return [...LIBRARY, ...custom].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getExerciseMap(): Promise<Map<string, Exercise>> {
  return new Map((await getExercises()).map((e) => [e.id, e]));
}

export async function getWorkouts(): Promise<Workout[]> {
  return (await getStore().list("workouts")).sort((a, b) =>
    a.startedAt < b.startedAt ? 1 : -1,
  );
}

export async function getActiveWorkout(): Promise<Workout | null> {
  return (await getWorkouts()).find((w) => w.endedAt === null) ?? null;
}

export async function getWorkoutSets(workoutId: string): Promise<WorkoutSet[]> {
  return (await getStore().list("workoutSets", { workoutId })).sort(
    (a, b) => a.setNo - b.setNo,
  );
}

/** Every set ever logged for an exercise, oldest workout first. */
export async function getExerciseHistory(
  exerciseId: string,
): Promise<WorkoutSet[]> {
  return getStore().list("workoutSets", { exerciseId });
}

/**
 * Working sets of the last `n` earlier workouts that included this exercise, newest first.
 * Feeds the progression rules.
 */
export async function getRecentSessions(
  exerciseId: string,
  excludeWorkoutId: string,
  n = 3,
): Promise<WorkoutSet[][]> {
  const sets = (await getExerciseHistory(exerciseId)).filter(
    (s) => s.workoutId !== excludeWorkoutId && !s.isWarmup,
  );
  if (sets.length === 0) return [];
  const workouts = await getWorkouts();
  const order = new Map(workouts.map((w, i) => [w.id, i]));
  return [...new Set(sets.map((s) => s.workoutId))]
    .sort((a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9))
    .slice(0, n)
    .map((wid) =>
      sets.filter((s) => s.workoutId === wid).sort((a, b) => a.setNo - b.setNo),
    );
}

export async function getActiveEnrollment(): Promise<ProgramEnrollment | null> {
  return (
    (await getStore().list("programEnrollments", { active: true }))[0] ?? null
  );
}

/** Working sets from the most recent earlier workout that included this exercise ("last time"). */
export async function getLastSession(
  exerciseId: string,
  excludeWorkoutId: string,
): Promise<WorkoutSet[]> {
  const sets = (await getExerciseHistory(exerciseId)).filter(
    (s) => s.workoutId !== excludeWorkoutId,
  );
  if (sets.length === 0) return [];
  const workouts = await getWorkouts();
  const order = new Map(workouts.map((w, i) => [w.id, i]));
  const latest = [...new Set(sets.map((s) => s.workoutId))].sort(
    (a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9),
  )[0];
  return sets
    .filter((s) => s.workoutId === latest && !s.isWarmup)
    .sort((a, b) => a.setNo - b.setNo);
}

export type RoutineWithItems = Routine & { items: RoutineExercise[] };

export async function getRoutines(): Promise<RoutineWithItems[]> {
  const store = getStore();
  const [routines, items] = await Promise.all([
    store.list("routines"),
    store.list("routineExercises"),
  ]);
  return routines
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((r) => ({
      ...r,
      items: items
        .filter((i) => i.routineId === r.id)
        .sort((a, b) => a.position - b.position),
    }));
}

export async function getSetsBetween(
  fromISO: string,
  toISO: string,
): Promise<{ workout: Workout; sets: WorkoutSet[] }[]> {
  const workouts = (await getWorkouts()).filter(
    (w) => w.startedAt >= fromISO && w.startedAt <= toISO,
  );
  return Promise.all(
    workouts.map(async (workout) => ({
      workout,
      sets: await getWorkoutSets(workout.id),
    })),
  );
}
