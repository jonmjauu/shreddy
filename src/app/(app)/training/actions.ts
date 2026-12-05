"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import {
  getActiveEnrollment,
  getActiveWorkout,
  getExerciseHistory,
  getExerciseMap,
  getRoutines,
  getWorkoutSets,
} from "@/lib/data/training";
import { newId, nowISO, num, requireSession, str } from "@/lib/server-action";
import { detectPRs, type PR } from "@/lib/training/stats";
import { todayISO } from "@/lib/dates";
import { getProgram } from "@/lib/training/programs";

export async function startWorkout(formData: FormData) {
  await requireSession();
  const active = await getActiveWorkout();
  if (active) redirect(`/training/workout/${active.id}`);

  const routineId = str(formData, "routineId");
  const routine = routineId
    ? (await getRoutines()).find((r) => r.id === routineId)
    : undefined;
  const workout = await getStore().put("workouts", {
    id: newId(),
    routineId: routine?.id ?? null,
    exerciseIds: routine ? routine.items.map((i) => i.exerciseId) : [],
    startedAt: nowISO(),
    endedAt: null,
    notes: null,
  });
  revalidatePath("/", "layout");
  redirect(`/training/workout/${workout.id}`);
}

async function loadWorkout(id: string | null) {
  if (!id) throw new Error("Missing workout");
  const w = await getStore().get("workouts", id);
  if (!w) throw new Error("Workout not found");
  return w;
}

export async function addExercise(formData: FormData) {
  await requireSession();
  const w = await loadWorkout(str(formData, "workoutId"));
  const exerciseId = str(formData, "exerciseId");
  if (!exerciseId || !(await getExerciseMap()).has(exerciseId))
    throw new Error("Unknown exercise");
  const ids = w.exerciseIds ?? [];
  if (!ids.includes(exerciseId))
    await getStore().put("workouts", {
      ...w,
      exerciseIds: [...ids, exerciseId],
    });
  revalidatePath(`/training/workout/${w.id}`);
}

export async function createExercise(formData: FormData) {
  await requireSession();
  const name = str(formData, "name");
  const primaryMuscle = str(formData, "primaryMuscle");
  if (!name || !primaryMuscle) throw new Error("Name and muscle are required");
  const ex = await getStore().put("exercises", {
    id: newId(),
    name,
    primaryMuscle,
    secondaryMuscles: [],
    equipment: str(formData, "equipment"),
    instructions: null,
    createdAt: nowISO(),
  });
  const workoutId = str(formData, "workoutId");
  if (workoutId) {
    const w = await loadWorkout(workoutId);
    await getStore().put("workouts", {
      ...w,
      exerciseIds: [...(w.exerciseIds ?? []), ex.id],
    });
    revalidatePath(`/training/workout/${w.id}`);
  }
}

export type LogSetState = {
  prs?: PR[];
  error?: string;
  loggedAt?: number;
  restSeconds?: number;
};

export async function logSet(
  _prev: LogSetState,
  formData: FormData,
): Promise<LogSetState> {
  await requireSession();
  try {
    const w = await loadWorkout(str(formData, "workoutId"));
    const exerciseId = str(formData, "exerciseId");
    if (!exerciseId) return { error: "Missing exercise" };
    const reps = num(formData, "reps", { min: 1, max: 500 });
    if (!reps) return { error: "Enter reps" };
    const weightKg = num(formData, "weightKg", { min: 0, max: 1000 });
    const rpe = num(formData, "rpe", { min: 1, max: 10 });
    const isWarmup = formData.get("isWarmup") === "on";

    const existing = (await getWorkoutSets(w.id)).filter(
      (s) => s.exerciseId === exerciseId,
    );
    const history = await getExerciseHistory(exerciseId);
    const set = await getStore().put("workoutSets", {
      id: newId(),
      workoutId: w.id,
      exerciseId,
      setNo: existing.length + 1,
      reps,
      weightKg: weightKg || null,
      rpe,
      isWarmup,
    });
    revalidatePath(`/training/workout/${w.id}`);
    // Compound lifts get longer rest by default.
    const heavy = ["squat", "deadlift", "bench", "press", "row"].some((k) =>
      exerciseId.includes(k),
    );
    return {
      prs: detectPRs(history, set),
      loggedAt: Date.now(),
      restSeconds: isWarmup ? 60 : heavy ? 150 : 90,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save" };
  }
}

export async function deleteSet(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (id) await getStore().remove("workoutSets", id);
  revalidatePath("/training", "layout");
}

export async function finishWorkout(formData: FormData) {
  await requireSession();
  const w = await loadWorkout(str(formData, "workoutId"));
  await getStore().put("workouts", {
    ...w,
    endedAt: nowISO(),
    notes: str(formData, "notes") ?? w.notes,
  });
  // A finished program session moves the program on to the next day.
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
  revalidatePath("/", "layout");
  redirect("/training");
}

export async function discardWorkout(formData: FormData) {
  await requireSession();
  const w = await loadWorkout(str(formData, "workoutId"));
  const store = getStore();
  for (const s of await getWorkoutSets(w.id))
    await store.remove("workoutSets", s.id);
  await store.remove("workouts", w.id);
  revalidatePath("/", "layout");
  redirect("/training");
}

export type RoutineState = { error?: string };

export async function createRoutine(
  _prev: RoutineState,
  formData: FormData,
): Promise<RoutineState> {
  await requireSession();
  const name = str(formData, "name");
  const exerciseIds = formData.getAll("exerciseId").map(String).filter(Boolean);
  if (!name) return { error: "Give the routine a name." };
  if (exerciseIds.length === 0) return { error: "Pick at least one exercise." };
  const known = await getExerciseMap();
  if (exerciseIds.some((id) => !known.has(id)))
    return { error: "Unknown exercise." };

  const store = getStore();
  const routine = await store.put("routines", {
    id: newId(),
    name,
    createdAt: nowISO(),
  });
  const sets = num(formData, "targetSets", { min: 1, max: 10 }) ?? 3;
  const reps = num(formData, "targetReps", { min: 1, max: 50 }) ?? 10;
  for (const [i, exerciseId] of exerciseIds.entries()) {
    await store.put("routineExercises", {
      id: newId(),
      routineId: routine.id,
      exerciseId,
      position: i,
      targetSets: sets,
      targetReps: reps,
    });
  }
  revalidatePath("/training");
  redirect("/training");
}

export async function deleteRoutine(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (!id) return;
  const store = getStore();
  for (const i of await store.list("routineExercises", { routineId: id }))
    await store.remove("routineExercises", i.id);
  await store.remove("routines", id);
  revalidatePath("/training");
}

/** Saves the exercises of a workout as a reusable routine. */
export async function saveAsRoutine(formData: FormData) {
  await requireSession();
  const w = await loadWorkout(str(formData, "workoutId"));
  const sets = await getWorkoutSets(w.id);
  const ids = [
    ...new Set([...(w.exerciseIds ?? []), ...sets.map((s) => s.exerciseId)]),
  ];
  if (ids.length === 0) return;
  const store = getStore();
  const name = str(formData, "name") ?? `Workout ${w.startedAt.slice(0, 10)}`;
  const routine = await store.put("routines", {
    id: newId(),
    name,
    createdAt: nowISO(),
  });
  for (const [i, exerciseId] of ids.entries()) {
    const done = sets.filter((s) => s.exerciseId === exerciseId && !s.isWarmup);
    await store.put("routineExercises", {
      id: newId(),
      routineId: routine.id,
      exerciseId,
      position: i,
      targetSets: done.length || 3,
      targetReps: done[0]?.reps ?? 10,
    });
  }
  await store.put("workouts", { ...w, routineId: routine.id });
  revalidatePath("/training", "layout");
}

/** Replaces an exercise that has no sets yet in this workout with another one. */
export async function swapExercise(formData: FormData) {
  await requireSession();
  const w = await loadWorkout(str(formData, "workoutId"));
  const from = str(formData, "fromId");
  const to = str(formData, "toId");
  if (!from || !to || !(await getExerciseMap()).has(to))
    throw new Error("Unknown exercise");
  const logged = (await getWorkoutSets(w.id)).some(
    (s) => s.exerciseId === from,
  );
  if (logged) throw new Error("Sets are already logged for this exercise");
  const ids = (w.exerciseIds ?? []).filter((id) => id !== to);
  await getStore().put("workouts", {
    ...w,
    exerciseIds: ids.map((id) => (id === from ? to : id)),
  });
  revalidatePath(`/training/workout/${w.id}`);
}

/** Starts a built-in program: one routine per program day; any running program is stopped. */
export async function enrollProgram(formData: FormData) {
  await requireSession();
  const program = getProgram(str(formData, "programId") ?? "");
  if (!program) throw new Error("Unknown program");
  const store = getStore();
  const current = await getActiveEnrollment();
  if (current)
    await store.put("programEnrollments", { ...current, active: false });

  const routineIds: string[] = [];
  for (const day of program.days) {
    const routine = await store.put("routines", {
      id: newId(),
      name: `${program.name}: ${day.name}`,
      createdAt: nowISO(),
    });
    for (const [i, [slug, sets, reps]] of day.items.entries())
      await store.put("routineExercises", {
        id: newId(),
        routineId: routine.id,
        exerciseId: `lib:${slug}`,
        position: i,
        targetSets: sets,
        targetReps: reps,
      });
    routineIds.push(routine.id);
  }
  await store.put("programEnrollments", {
    id: newId(),
    programId: program.id,
    routineIds,
    nextDay: 0,
    completedSessions: 0,
    active: true,
    startedOn: todayISO(),
    createdAt: nowISO(),
  });
  revalidatePath("/", "layout");
}

export async function stopProgram() {
  await requireSession();
  const current = await getActiveEnrollment();
  if (current)
    await getStore().put("programEnrollments", { ...current, active: false });
  revalidatePath("/", "layout");
}
