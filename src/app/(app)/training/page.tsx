import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Play, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import {
  getActiveEnrollment,
  getExerciseMap,
  getRoutines,
  getWorkoutSets,
  getWorkouts,
} from "@/lib/data/training";
import { volumeKg } from "@/lib/training/stats";
import { PROGRAMS, getProgram, programPosition } from "@/lib/training/programs";
import {
  deleteRoutine,
  enrollProgram,
  startWorkout,
  stopProgram,
} from "./actions";

export default function TrainingPage() {
  return (
    <>
      <PageHeader
        title="Training"
        subtitle="Log workouts, follow routines and beat last time."
      />
      <Suspense fallback={<div className="h-96" />}>
        <Training />
      </Suspense>
    </>
  );
}

function minutes(from: string, to: string | null) {
  if (!to) return null;
  return Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60000));
}

async function Training() {
  await connection();
  const [workouts, allRoutines, exMap, enrollment] = await Promise.all([
    getWorkouts(),
    getRoutines(),
    getExerciseMap(),
    getActiveEnrollment(),
  ]);
  const program = enrollment ? getProgram(enrollment.programId) : undefined;
  const position =
    program && enrollment
      ? programPosition(program, enrollment.completedSessions)
      : null;
  const programRoutineIds = new Set(enrollment?.routineIds ?? []);
  const routines = allRoutines.filter((r) => !programRoutineIds.has(r.id));
  const nextRoutine = enrollment
    ? allRoutines.find(
        (r) => r.id === enrollment.routineIds[enrollment.nextDay],
      )
    : undefined;
  const active = workouts.find((w) => w.endedAt === null);
  const history = await Promise.all(
    workouts
      .filter((w) => w.endedAt !== null)
      .slice(0, 10)
      .map(async (w) => ({ w, sets: await getWorkoutSets(w.id) })),
  );
  const routineName = new Map(allRoutines.map((r) => [r.id, r.name]));

  return (
    <div className="space-y-4">
      {active ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-brand">
          <div>
            <CardTitle>Workout in progress</CardTitle>
            <p className="text-sm text-muted-foreground">
              {active.routineId
                ? routineName.get(active.routineId)
                : "Free workout"}{" "}
              · started{" "}
              {new Date(active.startedAt).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <Link
            href={`/training/workout/${active.id}`}
            className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white"
          >
            Continue
          </Link>
        </Card>
      ) : (
        <form action={startWorkout}>
          <Button type="submit">
            <Play className="size-4" /> Start empty workout
          </Button>
        </form>
      )}

      <Card>
        <CardTitle>Program</CardTitle>
        {program && position && enrollment ? (
          <div className="mt-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">{program.name}</p>
                <p className="text-sm text-muted-foreground">
                  {position.finished
                    ? "Program complete. Start it again or pick another."
                    : `Week ${position.week} of ${position.totalWeeks} · ${enrollment.completedSessions} sessions done`}
                  {position.deloadWeek && !position.finished && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                      Deload week
                    </span>
                  )}
                </p>
              </div>
              {nextRoutine && !active && (
                <form action={startWorkout}>
                  <input
                    type="hidden"
                    name="routineId"
                    value={nextRoutine.id}
                  />
                  <Button type="submit">
                    <Play className="size-4" /> Start{" "}
                    {nextRoutine.name.split(": ").at(-1)}
                  </Button>
                </form>
              )}
            </div>
            {nextRoutine && (
              <p className="text-xs text-muted-foreground">
                Next:{" "}
                {nextRoutine.items
                  .map(
                    (i) =>
                      `${exMap.get(i.exerciseId)?.name ?? "?"} ${i.targetSets}×${i.targetReps}`,
                  )
                  .join(" · ")}
              </p>
            )}
            <form action={stopProgram}>
              <button
                type="submit"
                className="text-xs text-muted-foreground hover:text-red-600"
              >
                Stop program
              </button>
            </form>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Pick a guided program. Weights go up automatically when you hit
              your reps, with deload weeks built in.
            </p>
            <ul className="mt-2 divide-y divide-border">
              {PROGRAMS.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {p.name}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        {p.level} · {p.daysPerWeek} days/week · {p.weeks} weeks
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{p.summary}</p>
                  </div>
                  <form action={enrollProgram}>
                    <input type="hidden" name="programId" value={p.id} />
                    <Button type="submit" variant="outline">
                      Start program
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <CardTitle>Routines</CardTitle>
          <Link
            href="/training/routines/new"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand"
          >
            <Plus className="size-4" /> New routine
          </Link>
        </div>
        {routines.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No routines yet. Create one, or save a finished workout as a
            routine.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {routines.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{r.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.items
                      .map(
                        (i) =>
                          `${exMap.get(i.exerciseId)?.name ?? "?"} ${i.targetSets}×${i.targetReps}`,
                      )
                      .join(" · ")}
                  </p>
                </div>
                {!active && (
                  <form action={startWorkout}>
                    <input type="hidden" name="routineId" value={r.id} />
                    <Button type="submit" variant="outline">
                      Start
                    </Button>
                  </form>
                )}
                <form action={deleteRoutine}>
                  <input type="hidden" name="id" value={r.id} />
                  <button
                    type="submit"
                    className="text-xs text-muted-foreground hover:text-red-600"
                  >
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>History</CardTitle>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Finished workouts show up here.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {history.map(({ w, sets }) => {
              const names = [
                ...new Set(
                  sets.map((s) => exMap.get(s.exerciseId)?.name ?? "?"),
                ),
              ];
              return (
                <li key={w.id}>
                  <Link
                    href={`/training/workout/${w.id}`}
                    className="block py-3 hover:bg-muted/50"
                  >
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">
                        {new Date(w.startedAt).toLocaleDateString("en-GB", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                        {w.routineId && routineName.get(w.routineId)
                          ? ` · ${routineName.get(w.routineId)}`
                          : ""}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {minutes(w.startedAt, w.endedAt)} min ·{" "}
                        {volumeKg(sets).toLocaleString()} kg
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {names.join(", ") || "No sets logged"}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
