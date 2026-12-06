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

  const dateLabel = new Date(`${today}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const openParts = todayScore.parts.filter((p) => p.points === 0);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <section aria-labelledby="today-heading" className="pb-6">
        <h1 id="today-heading" className="text-base font-semibold">
          {greeting(hour)}
          {profile?.displayName ? `, ${profile.displayName}` : ""}
          <span className="font-normal text-muted-foreground">
            . {dateLabel}
          </span>
        </h1>

        {goal ? (
          <div className="mt-6">
            <MacroSummary totals={totals} goal={goal} />
          </div>
        ) : (
          <div className="mt-6 max-w-xl">
            <p className="font-display text-5xl leading-none font-extrabold sm:text-6xl">
              Set your goal to load the bar
            </p>
            <p className="mt-3 text-muted-foreground">
              Two minutes: your stats and goal become daily calorie and macro
              targets.
            </p>
            <Link
              href="/onboarding"
              className="mt-5 inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white"
            >
              Set goal
            </Link>
            <div className="mt-6">
              <MacroSummary totals={totals} goal={goal} />
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {MEALS.map((m) => (
            <Link
              key={m.id}
              href={`/food/add?meal=${m.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-sm font-medium hover:border-foreground/40"
            >
              <Plus className="size-3.5" /> {m.label}
            </Link>
          ))}
          <Link
            href="/food"
            className="ml-auto text-sm font-medium text-brand underline-offset-4 hover:underline"
          >
            Open food log
          </Link>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
        <Card>
          <div className="flex items-center gap-2">
            <Dumbbell className="size-4 text-muted-foreground" />
            <CardTitle>Training</CardTitle>
          </div>
          {active ? (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p>Workout in progress</p>
              <Link
                href={`/training/workout/${active.id}`}
                className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white"
              >
                Continue workout
              </Link>
            </div>
          ) : (
            <>
              {lastDone && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Last session{" "}
                  {new Date(lastDone.startedAt).toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                  {lastDone.routineId && routineName.get(lastDone.routineId)
                    ? `, ${routineName.get(lastDone.routineId)}`
                    : ""}
                  , {volumeKg(lastSets).toLocaleString("en-GB")} kg moved
                </p>
              )}
              {routines.length > 0 && (
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {routines.slice(0, 3).map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="font-display text-xl font-bold">
                        {r.name}
                      </span>
                      <form action={startWorkout}>
                        <input type="hidden" name="routineId" value={r.id} />
                        <Button
                          type="submit"
                          variant="outline"
                          className="h-9"
                          aria-label={`Start ${r.name}`}
                        >
                          Start
                        </Button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
              <form action={startWorkout} className="mt-3">
                <Button
                  type="submit"
                  variant={routines.length ? "ghost" : "primary"}
                  className={routines.length ? "-ml-4" : undefined}
                >
                  Start empty workout
                </Button>
              </form>
            </>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Scale className="size-4 text-muted-foreground" />
            <CardTitle>Weight</CardTitle>
          </div>
          {latest ? (
            <div className="mt-3">
              <p className="flex items-baseline gap-2">
                <span className="font-display text-5xl leading-none font-extrabold tabular-nums">
                  {latest.avg.toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">
                  kg, 7-day average
                </span>
              </p>
              {weekAgo && (
                <p
                  className={`mt-1 text-sm font-medium tabular-nums ${latest.avg - weekAgo.avg < 0 ? "text-brand" : "text-muted-foreground"}`}
                >
                  {latest.avg - weekAgo.avg > 0 ? "+" : ""}
                  {(latest.avg - weekAgo.avg).toFixed(1)} kg this week
                </p>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No weigh-ins yet. Log one below to start your trend.
            </p>
          )}
          {!weighedToday && (
            <div className="mt-4">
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
        <Card className="border-l-4 border-l-foreground/60">
          <CardTitle>Use soon</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {expiring
              .map(
                (i) =>
                  `${i.name}${i.expiresOn && i.expiresOn < today ? " (expired)" : ""}`,
              )
              .join(", ")}
          </p>
          <Link
            href="/pantry"
            className="mt-2 inline-block text-sm font-medium text-brand"
          >
            Get meal ideas from your pantry
          </Link>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-baseline justify-between">
            <CardTitle>Daily score</CardTitle>
            <span className="font-display text-4xl leading-none font-extrabold tabular-nums">
              {todayScore.score}
              <span className="text-lg font-semibold text-muted-foreground">
                {" "}
                / 100
              </span>
            </span>
          </div>
          <div
            aria-hidden
            className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-[2px]"
          >
            {todayScore.parts.map((p) => (
              <span
                key={p.key}
                className={p.points ? "bg-brand" : "bg-muted"}
                style={{ flexGrow: p.max }}
              />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {openParts.length
              ? `Still open: ${openParts.map((p) => p.label.toLowerCase()).join(", ")}.`
              : "Everything ticked off today."}
          </p>
          <Link
            href="/habits"
            className="mt-2 inline-block text-sm font-medium text-brand"
          >
            Check in sleep, steps and mood
          </Link>
        </Card>

        <WaterCard waterMl={habit?.waterMl ?? 0} />
      </div>
    </div>
  );
}
