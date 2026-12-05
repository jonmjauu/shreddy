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
  getExercises,
  getLastSession,
  getWorkoutSets,
} from "@/lib/data/training";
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
  const lastSessions = new Map(
    await Promise.all(
      ids.map(async (e) => [e, await getLastSession(e, id)] as const),
    ),
  );
  const active = workout.endedAt === null;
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
                  defaults={{
                    reps: prev ? String(prev.reps) : "",
                    weightKg: prev?.weightKg ? String(prev.weightKg) : "",
                  }}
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
