import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { isAiConfigured } from "@/lib/ai/openrouter";
import { getPlanEntries } from "@/lib/data/plan";
import { addDays, formatDay, todayISO, weekStart } from "@/lib/dates";
import { sum } from "@/lib/nutrition/totals";
import { getActiveGoal } from "@/lib/data/profile";
import { deletePlanEntry, logPlanEntry } from "./actions";
import { GenerateForm } from "./generate-form";

export default function PlanPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Plan />
    </Suspense>
  );
}

const MEAL_LABEL = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
} as const;

async function Plan() {
  await connection();
  const today = todayISO();
  const nextMonday = addDays(weekStart(today), 7);
  const [entries, goal] = await Promise.all([
    getPlanEntries(today, addDays(today, 13)),
    getActiveGoal(),
  ]);
  const days = [...new Set(entries.map((e) => e.planDay))];
  // Batch-cooked meals: same title on consecutive days.
  const prep = new Map<string, { title: string; days: string[] }>();
  for (const e of entries.filter(
    (e) => e.meal === "lunch" || e.meal === "dinner",
  )) {
    const k = `${e.meal}:${e.title}`;
    const cur = prep.get(k) ?? { title: e.title, days: [] };
    cur.days.push(e.planDay);
    prep.set(k, cur);
  }
  const batches = [...prep.values()].filter((b) => b.days.length > 1);

  return (
    <div className="space-y-4">
      <Card>
        <GenerateForm
          aiConfigured={isAiConfigured()}
          hasPlan={entries.length > 0}
          starts={[
            { value: today, label: `Starting today (${formatDay(today)})` },
            {
              value: nextMonday,
              label: `Next week (${formatDay(nextMonday)})`,
            },
          ]}
        />
        {!goal && (
          <p className="mt-2 text-sm text-muted-foreground">
            No calorie target yet, so portions assume about 2000 kcal a day.{" "}
            <Link href="/onboarding" className="text-brand">
              Set your goal
            </Link>
            .
          </p>
        )}
      </Card>

      {batches.length > 0 && (
        <Card>
          <CardTitle>Prep sessions</CardTitle>
          <ul className="mt-2 space-y-1 text-sm">
            {batches.map((b) => (
              <li key={b.title + b.days[0]}>
                <span className="font-medium">{b.title}</span>{" "}
                <span className="text-muted-foreground">
                  · cook on {formatDay(b.days[0])} for {b.days.length} days
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {days.length === 0 ? (
        <Card className="text-sm text-muted-foreground">
          No plan yet. Plan your week and the shopping list fills itself.
        </Card>
      ) : (
        days.map((day) => {
          const mine = entries.filter((e) => e.planDay === day);
          const t = sum(mine);
          return (
            <Card key={day}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <CardTitle>
                  {day === today ? "Today" : formatDay(day)}
                </CardTitle>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {Math.round(t.kcal)} kcal · {Math.round(t.proteinG)} g protein
                  {goal
                    ? ` (target ${goal.kcalTarget} / ${goal.proteinG} g)`
                    : ""}
                </span>
              </div>
              <ul className="mt-2 divide-y divide-border">
                {mine.map((e) => (
                  <li
                    key={e.id}
                    className="flex flex-wrap items-center gap-2 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="text-muted-foreground">
                          {MEAL_LABEL[e.meal]}:
                        </span>{" "}
                        <span className="font-medium">{e.title}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {e.ingredients
                          .map((i) => `${i.name} ${i.grams} g`)
                          .join(", ")}{" "}
                        · {e.kcal} kcal · {e.proteinG} g P
                      </p>
                    </div>
                    {day === today && (
                      <form action={logPlanEntry}>
                        <input type="hidden" name="id" value={e.id} />
                        <button
                          type="submit"
                          className="rounded-full border border-border px-2.5 py-1 text-xs hover:bg-muted"
                        >
                          Log it
                        </button>
                      </form>
                    )}
                    <form action={deletePlanEntry}>
                      <input type="hidden" name="id" value={e.id} />
                      <button
                        type="submit"
                        className="text-xs text-muted-foreground hover:text-red-600"
                        aria-label="Remove from plan"
                      >
                        ✕
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })
      )}
    </div>
  );
}
