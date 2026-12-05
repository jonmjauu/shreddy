import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Dumbbell, Plus, Scale } from "lucide-react";
import { MacroSummary } from "@/components/macro-summary";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { WaterCard } from "@/components/water-card";
import { getDayInputs } from "@/lib/data/habits";
import { dailyScore } from "@/lib/habits/score";
import { IdeasPanel } from "@/components/ideas-panel";
import { getExpiringSoon } from "@/lib/data/pantry";
import { WeightForm } from "@/app/(app)/body/weight-form";
import { startWorkout } from "@/app/(app)/training/actions";
import { getHabit, getWeights } from "@/lib/data/body";
import { getFoodLogs, MEALS } from "@/lib/data/food";
import { getActiveGoal, getProfile } from "@/lib/data/profile";
import { getRoutines, getWorkoutSets, getWorkouts } from "@/lib/data/training";
import { addDays, todayISO } from "@/lib/dates";
import { sum } from "@/lib/nutrition/totals";
import { volumeKg } from "@/lib/training/stats";
import { movingAverage } from "@/lib/trend";

export default function TodayPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Today />
    </Suspense>
  );
}

function greeting(hour: number) {
  return hour < 5
    ? "Good night"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";
}

async function Today() {
  await connection();
  const today = todayISO();
  const [profile, goal, logs, weights, habit, workouts, routines] =
    await Promise.all([
      getProfile(),
      getActiveGoal(),
      getFoodLogs(today),
      getWeights(),
      getHabit(today),
      getWorkouts(),
      getRoutines(),
    ]);
  const expiring = await getExpiringSoon(today);
  const dayInputs = await getDayInputs(today, 1);
  const todayScore = dailyScore(dayInputs.get(today)!);

  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: process.env.APP_TIMEZONE || undefined,
    }).format(new Date()),
  );
  const totals = sum(logs);

  const trend = movingAverage(
    weights.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    7,
  );
  const latest = trend.at(-1);
  const weekAgo = [...trend].reverse().find((p) => p.day <= addDays(today, -7));
  const weighedToday = latest?.day === today;

  const active = workouts.find((w) => w.endedAt === null);
  const lastDone = workouts.find((w) => w.endedAt !== null);
  const lastSets = lastDone ? await getWorkoutSets(lastDone.id) : [];
  const routineName = new Map(routines.map((r) => [r.id, r.name]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">
          {greeting(hour)}
          {profile?.displayName ? `, ${profile.displayName}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground">
          {new Date(`${today}T12:00:00Z`).toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          })}
        </p>
      </div>

      {!goal && (
        <Card className="border-brand">
          <CardTitle>Set your goal to get started</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Two minutes: your stats and goal become daily calorie and macro
            targets.
          </p>
          <Link
            href="/onboarding"
            className="mt-3 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
          >
            Set goal
          </Link>
        </Card>
      )}

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <CardTitle>Food today</CardTitle>
          <Link href="/food" className="text-sm text-brand">
            Open log
          </Link>
        </div>
        <MacroSummary totals={totals} goal={goal} />
        <div className="mt-4 flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <Link
              key={m.id}
              href={`/food/add?meal=${m.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted"
            >
              <Plus className="size-3.5" /> {m.label}
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2">
            <Dumbbell className="size-4 text-muted-foreground" />
            <CardTitle>Training</CardTitle>
          </div>
          {active ? (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-sm">Workout in progress</p>
              <Link
                href={`/training/workout/${active.id}`}
                className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
              >
                Continue
              </Link>
            </div>
          ) : (
            <>
              {lastDone && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Last:{" "}
                  {new Date(lastDone.startedAt).toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                  {lastDone.routineId && routineName.get(lastDone.routineId)
                    ? ` · ${routineName.get(lastDone.routineId)}`
                    : ""}{" "}
                  · {volumeKg(lastSets).toLocaleString()} kg
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {routines.slice(0, 3).map((r) => (
                  <form key={r.id} action={startWorkout}>
                    <input type="hidden" name="routineId" value={r.id} />
                    <Button type="submit" variant="outline">
                      Start {r.name}
                    </Button>
                  </form>
                ))}
                <form action={startWorkout}>
                  <Button
                    type="submit"
                    variant={routines.length ? "ghost" : "primary"}
                  >
                    Start empty workout
                  </Button>
                </form>
              </div>
            </>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Scale className="size-4 text-muted-foreground" />
            <CardTitle>Weight</CardTitle>
          </div>
          {latest ? (
            <p className="mt-2 text-sm">
              <span className="text-2xl font-bold tabular-nums">
                {latest.avg.toFixed(1)}
              </span>{" "}
              kg 7-day average
              {weekAgo && (
                <span
                  className={`ml-2 tabular-nums ${latest.avg - weekAgo.avg < 0 ? "text-brand" : "text-muted-foreground"}`}
                >
                  {latest.avg - weekAgo.avg > 0 ? "+" : ""}
                  {(latest.avg - weekAgo.avg).toFixed(1)} kg this week
                </span>
              )}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No weigh-ins yet.
            </p>
          )}
          {!weighedToday && (
            <div className="mt-3">
              <WeightForm today={today} compact />
            </div>
          )}
        </Card>
      </div>

      {goal && (
        <Card>
          <CardTitle>Close today&apos;s gap</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {goal.kcalTarget - totals.kcal >= 0
              ? `${goal.kcalTarget - totals.kcal} kcal and ${Math.max(0, goal.proteinG - totals.proteinG)} g protein left today.`
              : `${totals.kcal - goal.kcalTarget} kcal over today; protein ${totals.proteinG} of ${goal.proteinG} g.`}
          </p>
          <div className="mt-3">
            <IdeasPanel trigger={0} focus={null} mode="gap" auto={false} />
          </div>
        </Card>
      )}

      {expiring.length > 0 && (
        <Card className="border-amber-500/50">
          <CardTitle>Use soon</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {expiring
              .map(
                (i) =>
                  `${i.name}${i.expiresOn && i.expiresOn < today ? " (expired)" : ""}`,
              )
              .join(", ")}
          </p>
          <Link href="/pantry" className="mt-2 inline-block text-sm text-brand">
            Get meal ideas from your pantry
          </Link>
        </Card>
      )}

      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle>Daily score</CardTitle>
          <span className="text-2xl font-bold tabular-nums">
            {todayScore.score}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Still open:{" "}
          {todayScore.parts
            .filter((p) => p.points === 0)
            .map((p) => p.label.toLowerCase())
            .join(", ") || "nothing, great day!"}
        </p>
        <Link href="/habits" className="mt-2 inline-block text-sm text-brand">
          Check in sleep, steps and mood
        </Link>
      </Card>

      <WaterCard waterMl={habit?.waterMl ?? 0} />
    </div>
  );
}
