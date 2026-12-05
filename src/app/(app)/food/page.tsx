import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { MacroSummary } from "@/components/macro-summary";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { getFoodLogs, MEALS } from "@/lib/data/food";
import { getActiveGoal } from "@/lib/data/profile";
import { addDays, formatDay, isDay, todayISO } from "@/lib/dates";
import { sum } from "@/lib/nutrition/totals";
import { copyPreviousDay, deleteFoodLog } from "./actions";

export default function FoodPage({ searchParams }: PageProps<"/food">) {
  return (
    <>
      <PageHeader
        title="Food"
        subtitle="Log what you eat; Shreddy tracks calories and macros against your targets."
      />
      <Suspense fallback={<div className="h-96" />}>
        <FoodDay searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FoodDay({
  searchParams,
}: {
  searchParams: PageProps<"/food">["searchParams"];
}) {
  await connection();
  const today = todayISO();
  const { day: dayParam } = await searchParams;
  const day = isDay(dayParam) && dayParam <= today ? dayParam : today;
  const [logs, goal] = await Promise.all([
    getFoodLogs(day),
    getActiveGoal(day),
  ]);
  const totals = sum(logs);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href={`/food?day=${addDays(day, -1)}`}
          aria-label="Previous day"
          className="rounded-lg p-2 hover:bg-muted"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <span className="min-w-36 text-center font-medium">
          {day === today ? "Today" : formatDay(day)}
        </span>
        {day < today ? (
          <Link
            href={`/food?day=${addDays(day, 1)}`}
            aria-label="Next day"
            className="rounded-lg p-2 hover:bg-muted"
          >
            <ChevronRight className="size-5" />
          </Link>
        ) : (
          <span className="p-2 opacity-30">
            <ChevronRight className="size-5" />
          </span>
        )}
        {logs.length === 0 && (
          <form action={copyPreviousDay} className="ml-auto">
            <input type="hidden" name="day" value={day} />
            <Button type="submit" variant="outline">
              Copy previous day
            </Button>
          </form>
        )}
      </div>

      <Card>
        <MacroSummary totals={totals} goal={goal} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {MEALS.map((meal) => {
          const items = logs.filter((l) => l.meal === meal.id);
          const mealTotals = sum(items);
          return (
            <Card key={meal.id}>
              <div className="flex items-center justify-between">
                <CardTitle>{meal.label}</CardTitle>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {mealTotals.kcal} kcal
                </span>
              </div>
              <ul className="mt-2 divide-y divide-border">
                {items.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center gap-3 py-2 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{l.foodName}</p>
                      <p className="text-xs text-muted-foreground">
                        {l.grams} g · P {l.proteinG} · C {l.carbsG} · F {l.fatG}
                      </p>
                    </div>
                    <span className="tabular-nums">{Math.round(l.kcal)}</span>
                    <form action={deleteFoodLog}>
                      <input type="hidden" name="id" value={l.id} />
                      <button
                        type="submit"
                        className="text-xs text-muted-foreground hover:text-red-600"
                        aria-label={`Remove ${l.foodName}`}
                      >
                        ✕
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
              <Link
                href={`/food/add?day=${day}&meal=${meal.id}`}
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand"
              >
                <Plus className="size-4" /> Add food
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
