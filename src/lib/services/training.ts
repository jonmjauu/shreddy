import "server-only";
import { getStore } from "@/lib/storage";
import type { Workout, WorkoutSet } from "@/lib/storage/types";
import {
  getActiveEnrollment,
  getActiveWorkout,
  getExerciseHistory,
  getExerciseMap,
  getExercises,
  getRecentSessions,
  getRoutines,
  getWorkoutSets,
} from "@/lib/data/training";
import { newId, nowISO } from "@/lib/server-action";
import { getProgram, programPosition } from "@/lib/training/programs";
import { suggestNext, type Suggestion } from "@/lib/training/progression";
import { detectPRs, type PR } from "@/lib/training/stats";

/** Shared by the web actions and the app API, so both behave the same. */

export async function loadWorkout(id: string | null): Promise<Workout> {
  if (!id) throw new Error("Missing workout");
  const w = await getStore().get("workouts", id);
  if (!w) throw new Error("Workout not found");
  return w;
}

/** Starts a workout (from a routine or empty); returns the running one if there is one. */
export async function startWorkout(routineId: string | null): Promise<Workout> {
  const active = await getActiveWorkout();
  if (active) return active;
  const routine = routineId
    ? (await getRoutines()).find((r) => r.id === routineId)
    : undefined;
  return getStore().put("workouts", {
    id: newId(),
    routineId: routine?.id ?? null,
    exerciseIds: routine ? routine.items.map((i) => i.exerciseId) : [],
    startedAt: nowISO(),
    endedAt: null,
    notes: null,
  });
}

/** Everything the workout screen needs: exercises in order, sets, last time and today's suggestion. */
export async function getWorkoutView(id: string) {
  const workout = await getStore().get("workouts", id);
  if (!workout) return null;
  const [sets, exercises, routines, enrollment] = await Promise.all([
    getWorkoutSets(id),
    getExercises(),
    getRoutines(),
    getActiveEnrollment(),
  ]);
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const ids = [
    ...new Set([
      ...(workout.exerciseIds ?? []),
      ...sets.map((s) => s.exerciseId),
    ]),
  ];
  const recent = new Map(
    await Promise.all(
      ids.map(async (e) => [e, await getRecentSessions(e, id)] as const),
    ),
  );
  const lastSessions = new Map(
    [...recent].map(([e, sessions]) => [e, sessions[0] ?? []]),
  );
  const others = exercises.filter((e) => !ids.includes(e.id));
  const routine = routines.find((r) => r.id === workout.routineId);
  const program =
    enrollment &&
    workout.routineId &&
    enrollment.routineIds.includes(workout.routineId)
      ? getProgram(enrollment.programId)
      : undefined;
  const position =
    program && enrollment
      ? programPosition(program, enrollment.completedSessions)
      : null;
  // Targets come from the routine (or program day); otherwise from last time.
  const suggestions = new Map<string, Suggestion>(
    ids.map((e) => {
      const item = routine?.items.find((i) => i.exerciseId === e);
      const last = lastSessions.get(e) ?? [];
      const target = {
        sets: item?.targetSets ?? (last.length || 3),
        reps: item?.targetReps ?? last[0]?.reps ?? 10,
      };
      return [
        e,
        suggestNext(
          (recent.get(e) ?? []).map((s) => ({ sets: s })),
          target,
          exMap.get(e) ?? { primaryMuscle: "", equipment: null },
          position?.deloadWeek ?? false,
        ),
      ];
    }),
  );
  return {
    workout,
    sets,
    exercises,
    exMap,
    ids,
    lastSessions,
    others,
    program,
    position,
    suggestions,
  };
}

export type LoggedSet = {
  set: WorkoutSet;
  prs: PR[];
  restSeconds: number;
};

export async function logSet(input: {
  workoutId: string;
  exerciseId: string;
  reps: number;
  weightKg: number | null;
  rpe: number | null;
  isWarmup: boolean;
  id?: string;
}): Promise<LoggedSet> {
  const w = await loadWorkout(input.workoutId);
  if (!(await getExerciseMap()).has(input.exerciseId))
    throw new Error("Unknown exercise");
  const existing = (await getWorkoutSets(w.id)).filter(
    (s) => s.exerciseId === input.exerciseId,
  );
  const history = await getExerciseHistory(input.exerciseId);
  const set = await getStore().put("workoutSets", {
    id: input.id ?? newId(),
    workoutId: w.id,
    exerciseId: input.exerciseId,
    setNo: existing.length + 1,
    reps: input.reps,
    weightKg: input.weightKg || null,
    rpe: input.rpe,
    isWarmup: input.isWarmup,
  });
  if (!(w.exerciseIds ?? []).includes(input.exerciseId))
    await getStore().put("workouts", {
      ...w,
      exerciseIds: [...(w.exerciseIds ?? []), input.exerciseId],
    });
  // Compound lifts get longer rest by default.
  const heavy = ["squat", "deadlift", "bench", "press", "row"].some((k) =>
    input.exerciseId.includes(k),
  );
  return {
    set,
    prs: detectPRs(history, set),
    restSeconds: input.isWarmup ? 60 : heavy ? 150 : 90,
  };
}

/** Finishes a workout; a finished program session moves the program to the next day. */
export async function finishWorkout(id: string, notes: string | null) {
  const w = await loadWorkout(id);
  await getStore().put("workouts", {
    ...w,
    endedAt: nowISO(),
    notes: notes ?? w.notes,
  });
  const enrollment = await getActiveEnrollment();
  const dayIndex = w.routineId
    ? (enrollment?.routineIds.indexOf(w.routineId) ?? -1)
    : -1;
  if (enrollment && dayIndex >= 0 && (await getWorkoutSets(w.id)).length > 0)
    await getStore().put("programEnrollments", {
      ...enrollment,
      nextDay: (dayIndex + 1) % enrollment.routineIds.length,
      completedSessions: enrollment.completedSessions + 1,
    });
}

/** Replaces an exercise that has no sets yet in this workout with another one. */
export async function swapExercise(
  workoutId: string,
  from: string,
  to: string,
) {
  const w = await loadWorkout(workoutId);
  if (!(await getExerciseMap()).has(to)) throw new Error("Unknown exercise");
  const logged = (await getWorkoutSets(w.id)).some(
    (s) => s.exerciseId === from,
  );
  if (logged) throw new Error("Sets are already logged for this exercise");
  const ids = (w.exerciseIds ?? []).filter((x) => x !== to);
  await getStore().put("workouts", {
    ...w,
    exerciseIds: ids.map((x) => (x === from ? to : x)),
  });
}
