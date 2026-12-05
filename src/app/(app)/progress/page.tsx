import { connection } from "next/server";
import { Suspense } from "react";
import { WeeklyBars } from "@/components/charts/weekly-bars";
import { WeightChart } from "@/components/charts/weight-chart";
import { PageHeader } from "@/components/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { getWeights } from "@/lib/data/body";
import { getFoodLogsBetween } from "@/lib/data/food";
import { getActiveGoal } from "@/lib/data/profile";
import { getCheckInInput, getCheckIns } from "@/lib/data/checkin";
import { Button } from "@/components/ui/button";
import { saveCheckIn } from "./actions";
import { getSetsBetween } from "@/lib/data/training";
import { addDays, lastNDays, todayISO, weekStart } from "@/lib/dates";
import { sum } from "@/lib/nutrition/totals";
import { volumeKg } from "@/lib/training/stats";
import { movingAverage, weeklyAverages } from "@/lib/trend";

export default function ProgressPage() {
  return (
    <>
      <PageHeader
        title="Progress"
        subtitle="Trends over weeks matter more than any single day."
      />
      <Suspense fallback={<div className="h-96" />}>
        <Progress />
      </Suspense>
    </>
  );
}

const WEEKS = 8;

async function Progress() {
  await connection();
  const today = todayISO();
  const firstWeek = addDays(weekStart(today), -7 * (WEEKS - 1));
  const weekKeys = Array.from({ length: WEEKS }, (_, i) =>
    addDays(firstWeek, 7 * i),
  );

  const [weights, goal, logs, workouts, checkIn, history] = await Promise.all([
    getWeights(),
    getActiveGoal(),
    getFoodLogsBetween(firstWeek, today),
    getSetsBetween(`${firstWeek}T00:00:00`, `${today}T23:59:59`),
    getCheckInInput(today),
    getCheckIns(),
  ]);
  const thisWeeksCheckIn = history.find(
    (c) => c.weekStart === weekStart(today),
  );

  // Weight: last 90 days with the 7-day average, plus a weekly table.
  const series = movingAverage(
    weights.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    7,
  );
  const window = new Set(lastNDays(today, 90));
  const chart = series.filter((p) => window.has(p.day));
  const weekly = weeklyAverages(
    weights.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    weekStart,
  )
    .slice(-WEEKS)
    .reverse();

  // Calories and protein: average per logged day, per week.
  const daysLogged = new Map<string, typeof logs>();
  for (const l of logs)
    daysLogged.set(l.loggedOn, [...(daysLogged.get(l.loggedOn) ?? []), l]);
  const perWeek = (pick: (t: ReturnType<typeof sum>) => number) =>
    weekKeys.map((week) => {
      const days = [...daysLogged.entries()]
        .filter(([d]) => weekStart(d) === week)
        .map(([, ls]) => pick(sum(ls)));
      return {
        week,
        value: days.length
          ? Math.round(days.reduce((a, b) => a + b, 0) / days.length)
          : 0,
      };
    });

  const volume = weekKeys.map((week) => ({
    week,
    value: volumeKg(
      workouts
        .filter((w) => weekStart(w.workout.startedAt.slice(0, 10)) === week)
        .flatMap((w) => w.sets),
    ),
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {checkIn && (
        <Card className="lg:col-span-2" data-testid="check-in">
          <CardTitle>Weekly check-in</CardTitle>
          <p className="mt-1 text-sm">
            {thisWeeksCheckIn?.note ?? checkIn.result.note}
          </p>
          {!thisWeeksCheckIn && checkIn.result.estimatedTdee && (
            <p className="mt-1 text-xs text-muted-foreground">
              Estimated real maintenance from your logs and weight:{" "}
              {checkIn.result.estimatedTdee} kcal a day.
            </p>
          )}
          {thisWeeksCheckIn ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Done for this week
              {thisWeeksCheckIn.applied
                ? `: target changed from ${thisWeeksCheckIn.oldKcalTarget} to ${thisWeeksCheckIn.newKcalTarget} kcal.`
                : ", targets kept."}
            </p>
          ) : (
            checkIn.result.status !== "need-data" && (
              <form action={saveCheckIn} className="mt-3 flex flex-wrap gap-2">
                {checkIn.result.status === "adjust" && (
                  <Button type="submit" name="decision" value="apply">
                    Change to {checkIn.result.newKcalTarget} kcal
                  </Button>
                )}
                <Button
                  type="submit"
                  name="decision"
                  value="keep"
                  variant={
                    checkIn.result.status === "adjust" ? "outline" : "primary"
                  }
                >
                  Keep {checkIn.goal.kcalTarget} kcal
                </Button>
              </form>
            )
          )}
          {history.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-muted-foreground">
                Past check-ins
              </summary>
              <ul className="mt-2 space-y-1 text-xs">
                {history.slice(0, 12).map((c) => (
                  <li key={c.id}>
                    Week of {c.weekStart}: {c.avgWeightKg ?? "?"} kg avg,{" "}
                    {c.applied
                      ? `${c.oldKcalTarget} → ${c.newKcalTarget} kcal`
                      : `kept ${c.oldKcalTarget} kcal`}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
      )}
      <Card className="lg:col-span-2">
        <CardTitle>Weight, last 90 days</CardTitle>
        <p className="mb-3 text-sm text-muted-foreground">
          Dots are weigh-ins; the line is the 7-day average.
        </p>
        <WeightChart data={chart} targetKg={goal?.targetWeightKg} />
      </Card>

      <Card>
        <CardTitle>Weekly weight trend</CardTitle>
        {weekly.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No weigh-ins yet.
          </p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="py-1 font-normal">Week of</th>
                <th className="py-1 text-right font-normal">Average</th>
                <th className="py-1 text-right font-normal">Change</th>
                <th className="py-1 text-right font-normal">Weigh-ins</th>
              </tr>
            </thead>
            <tbody>
              {weekly.map((w) => (
                <tr key={w.week} className="border-t border-border">
                  <td className="py-2">
                    {new Date(`${w.week}T12:00:00Z`).toLocaleDateString(
                      "en-GB",
                      { day: "numeric", month: "short", timeZone: "UTC" },
                    )}
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {w.avg.toFixed(1)} kg
                  </td>
                  <td
                    className={`py-2 text-right tabular-nums ${w.change === null ? "" : w.change < 0 ? "text-brand" : w.change > 0 ? "text-amber-600" : ""}`}
                  >
                    {w.change === null
                      ? ""
                      : `${w.change > 0 ? "+" : ""}${w.change.toFixed(2)} kg`}
                  </td>
                  <td className="py-2 text-right tabular-nums text-muted-foreground">
                    {w.count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {goal?.rateKgPerWeek && (
          <p className="mt-3 text-xs text-muted-foreground">
            Goal: {goal.type === "lose" ? "−" : "+"}
            {goal.rateKgPerWeek} kg per week.
          </p>
        )}
      </Card>

      <Card>
        <CardTitle>Average calories per logged day</CardTitle>
        <WeeklyBars
          data={perWeek((t) => t.kcal)}
          unit="kcal"
          target={goal?.kcalTarget}
          targetLabel="target"
        />
      </Card>

      <Card>
        <CardTitle>Average protein per logged day</CardTitle>
        <WeeklyBars
          data={perWeek((t) => t.proteinG)}
          unit="g"
          target={goal?.proteinG}
          targetLabel="target"
        />
      </Card>

      <Card>
        <CardTitle>Weekly training volume</CardTitle>
        <WeeklyBars data={volume} unit="kg" />
      </Card>
    </div>
  );
}
