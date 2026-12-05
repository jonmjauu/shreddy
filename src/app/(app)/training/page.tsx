import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Play, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import {
  getExerciseMap,
  getRoutines,
  getWorkoutSets,
  getWorkouts,
} from "@/lib/data/training";
import { volumeKg } from "@/lib/training/stats";
import { deleteRoutine, startWorkout } from "./actions";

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
  const [workouts, routines, exMap] = await Promise.all([
    getWorkouts(),
    getRoutines(),
    getExerciseMap(),
  ]);
  const active = workouts.find((w) => w.endedAt === null);
  const history = await Promise.all(
    workouts
      .filter((w) => w.endedAt !== null)
      .slice(0, 10)
      .map(async (w) => ({ w, sets: await getWorkoutSets(w.id) })),
  );
  const routineName = new Map(routines.map((r) => [r.id, r.name]));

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
            className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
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
