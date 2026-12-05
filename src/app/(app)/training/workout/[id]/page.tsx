import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  getActiveEnrollment,
  getExercises,
  getRecentSessions,
  getRoutines,
  getWorkoutSets,
} from "@/lib/data/training";
import { getProgram, programPosition } from "@/lib/training/programs";
import {
  suggestNext,
  swapOptions,
  type Suggestion,
} from "@/lib/training/progression";
import { getStore } from "@/lib/storage";
import { MUSCLE_ORDER } from "@/lib/training/library";
import { volumeKg } from "@/lib/training/stats";
import type { WorkoutSet } from "@/lib/storage/types";
import {
  addExercise,
  createExercise,
  deleteSet,
  discardWorkout,
  finishWorkout,
  saveAsRoutine,
  swapExercise,
} from "../../actions";
import { LogSetForm } from "./log-set-form";

export default function WorkoutPage({
  params,
}: PageProps<"/training/workout/[id]">) {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Workout params={params} />
    </Suspense>
  );
}

const fmtSets = (sets: WorkoutSet[]) =>
  sets
    .map((s) => (s.weightKg ? `${s.weightKg}×${s.reps}` : `${s.reps} reps`))
    .join(", ");

async function Workout({
  params,
}: {
  params: PageProps<"/training/workout/[id]">["params"];
}) {
  await connection();
  const { id } = await params;
  const workout = await getStore().get("workouts", id);
  if (!workout) notFound();

  const [sets, exercises] = await Promise.all([
    getWorkoutSets(id),
    getExercises(),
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
  const active = workout.endedAt === null;
  // Swap candidates: anything not already in this workout.
  const others = exercises.filter((e) => !ids.includes(e.id));

  // Targets come from the routine (or program day); otherwise from last time.
  const [routines, enrollment] = await Promise.all([
    getRoutines(),
    getActiveEnrollment(),
  ]);
  const routine = routines.find((r) => r.id === workout.routineId);
  const program =
    enrollment && workout.routineId
      ? enrollment.routineIds.includes(workout.routineId)
        ? getProgram(enrollment.programId)
        : undefined
      : undefined;
  const position =
    program && enrollment
      ? programPosition(program, enrollment.completedSessions)
      : null;
  const suggestions = new Map<string, Suggestion>(
    ids.map((e) => {
      const item = routine?.items.find((i) => i.exerciseId === e);
      const last = lastSessions.get(e) ?? [];
      const target = {
        sets: item?.targetSets ?? (last.length || 3),
        reps: item?.targetReps ?? last[0]?.reps ?? 10,
      };
      const ex = exMap.get(e);
      return [
        e,
        suggestNext(
          (recent.get(e) ?? []).map((sets) => ({ sets })),
          target,
          ex ?? { primaryMuscle: "", equipment: null },
          position?.deloadWeek ?? false,
        ),
      ];
    }),
  );
  const started = new Date(workout.startedAt);

  return (
    <div className="space-y-4">
      <Link
        href="/training"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" /> Training
      </Link>
      <div>
        <h1 className="text-2xl font-bold">
          {active ? "Workout in progress" : "Workout"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {started.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}{" "}
          · started{" "}
          {started.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          · {volumeKg(sets).toLocaleString()} kg volume
        </p>
        {program && position && (
          <p className="mt-1 text-sm">
            {program.name} · week {position.week} of {position.totalWeeks}
            {position.deloadWeek && (
              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                Deload week
              </span>
            )}
          </p>
        )}
      </div>

      {ids.length === 0 && (
        <Card className="text-sm text-muted-foreground">
          Add your first exercise below.
        </Card>
      )}

      {ids.map((exerciseId) => {
        const ex = exMap.get(exerciseId);
        const mine = sets.filter((s) => s.exerciseId === exerciseId);
        const last = lastSessions.get(exerciseId) ?? [];
        const prev = mine.at(-1) ?? last[0];
        const next = suggestions.get(exerciseId);
        const swaps =
          active && ex && mine.length === 0
            ? {
                equipment: swapOptions(ex, others, "equipment", 4),
                injury: swapOptions(ex, others, "injury", 4),
              }
            : null;
        return (
          <Card key={exerciseId}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <CardTitle>{ex?.name ?? "Unknown exercise"}</CardTitle>
              {last.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  Last time: {fmtSets(last)}
                </span>
              )}
            </div>
            {active && next && (
              <p className="mt-1 text-xs" data-testid="suggestion">
                <span
                  className={
                    next.kind === "increase"
                      ? "font-medium text-brand"
                      : next.kind.startsWith("deload")
                        ? "font-medium text-amber-700"
                        : "font-medium"
                  }
                >
                  Today: {next.sets} ×{" "}
                  {next.weightKg ? `${next.weightKg} kg × ` : ""}
                  {next.reps}
                </span>{" "}
                <span className="text-muted-foreground">{next.reason}</span>
              </p>
            )}
            {swaps &&
              (swaps.equipment.length > 0 || swaps.injury.length > 0) && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-xs text-muted-foreground">
                    Swap exercise (busy equipment or injury)
                  </summary>
                  <div className="mt-2 space-y-2">
                    {(
                      [
                        ["Equipment busy", swaps.equipment],
                        ["Easier on an injury", swaps.injury],
                      ] as const
                    ).map(([label, opts]) =>
                      opts.length === 0 ? null : (
                        <div key={label}>
                          <p className="text-xs text-muted-foreground">
                            {label}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {opts.map((o) => (
                              <form key={o.id} action={swapExercise}>
                                <input
                                  type="hidden"
                                  name="workoutId"
                                  value={id}
                                />
                                <input
                                  type="hidden"
                                  name="fromId"
                                  value={exerciseId}
                                />
                                <input type="hidden" name="toId" value={o.id} />
                                <button
                                  type="submit"
                                  className="rounded-full border border-border px-2.5 py-1 text-xs hover:bg-muted"
                                >
                                  {o.name}
                                  <span className="text-muted-foreground">
                                    {" "}
                                    · {o.equipment}
                                  </span>
                                </button>
                              </form>
                            ))}
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </details>
              )}
            {mine.length > 0 && (
              <ol className="mt-3 space-y-1 text-sm">
                {mine.map((s) => (
                  <li key={s.id} className="flex items-center gap-3">
                    <span className="w-12 text-muted-foreground">
                      {s.isWarmup ? "W" : `Set ${s.setNo}`}
                    </span>
                    <span className="tabular-nums">
                      {s.weightKg
                        ? `${s.weightKg} kg × ${s.reps}`
                        : `${s.reps} reps`}
                    </span>
                    {s.rpe && (
                      <span className="text-xs text-muted-foreground">
                        RPE {s.rpe}
                      </span>
                    )}
                    {active && (
                      <form action={deleteSet} className="ml-auto">
                        <input type="hidden" name="id" value={s.id} />
                        <button
                          type="submit"
                          className="text-xs text-muted-foreground hover:text-red-600"
                          aria-label="Delete set"
                        >
                          ✕
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {active && (
              <div className="mt-3">
                <LogSetForm
                  workoutId={id}
                  exerciseId={exerciseId}
                  defaults={
                    mine.length === 0 && next && next.kind !== "start"
                      ? {
                          reps: String(next.reps),
                          weightKg: next.weightKg ? String(next.weightKg) : "",
                        }
                      : {
                          reps: prev ? String(prev.reps) : "",
                          weightKg: prev?.weightKg ? String(prev.weightKg) : "",
                        }
                  }
                />
              </div>
            )}
          </Card>
        );
      })}

      {active && (
        <>
          <Card>
            <form action={addExercise} className="flex flex-wrap gap-2">
              <input type="hidden" name="workoutId" value={id} />
              <Select
                name="exerciseId"
                className="max-w-sm"
                aria-label="Exercise"
                defaultValue=""
              >
                <option value="" disabled>
                  Add an exercise…
                </option>
                {MUSCLE_ORDER.map((m) => (
                  <optgroup key={m} label={m[0].toUpperCase() + m.slice(1)}>
                    {exercises
                      .filter(
                        (e) => e.primaryMuscle === m && !ids.includes(e.id),
                      )
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
                <optgroup label="Other">
                  {exercises
                    .filter(
                      (e) =>
                        !MUSCLE_ORDER.includes(e.primaryMuscle) &&
                        !ids.includes(e.id),
                    )
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                </optgroup>
              </Select>
              <Button type="submit" variant="outline">
                Add
              </Button>
            </form>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Exercise not listed? Create it
              </summary>
              <form
                action={createExercise}
                className="mt-3 flex flex-wrap gap-2"
              >
                <input type="hidden" name="workoutId" value={id} />
                <Input
                  name="name"
                  placeholder="Name"
                  required
                  className="max-w-56"
                />
                <Select
                  name="primaryMuscle"
                  className="max-w-40"
                  defaultValue="chest"
                >
                  {MUSCLE_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
                <Input
                  name="equipment"
                  placeholder="Equipment (optional)"
                  className="max-w-48"
                />
                <SubmitButton variant="outline">Create</SubmitButton>
              </form>
            </details>
          </Card>

          <Card>
            <form
              action={finishWorkout}
              className="flex flex-wrap items-center gap-2"
            >
              <input type="hidden" name="workoutId" value={id} />
              <Input
                name="notes"
                placeholder="Notes (optional)"
                className="max-w-md"
              />
              <SubmitButton pendingText="Finishing…">
                Finish workout
              </SubmitButton>
            </form>
            <div className="mt-3 flex flex-wrap gap-4">
              {!workout.routineId && ids.length > 0 && (
                <form action={saveAsRoutine} className="flex gap-2">
                  <input type="hidden" name="workoutId" value={id} />
                  <Input
                    name="name"
                    placeholder="Routine name"
                    className="max-w-48"
                  />
                  <Button type="submit" variant="ghost">
                    Save as routine
                  </Button>
                </form>
              )}
              <form action={discardWorkout}>
                <input type="hidden" name="workoutId" value={id} />
                <Button type="submit" variant="ghost" className="text-red-600">
                  Discard workout
                </Button>
              </form>
            </div>
          </Card>
        </>
      )}
      {!active && workout.notes && (
        <Card className="text-sm">{workout.notes}</Card>
      )}
    </div>
  );
}
