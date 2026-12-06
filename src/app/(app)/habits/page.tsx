import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { WaterCard } from "@/components/water-card";
import { getDayInputs } from "@/lib/data/habits";
import { formatDay, todayISO } from "@/lib/dates";
import { dailyScore, scoreColor, STREAKS, streak } from "@/lib/habits/score";
import { cn } from "@/lib/utils";
import { saveHabits } from "./actions";

export default function HabitsPage() {
  return (
    <>
      <PageHeader
        title="Habits"
        subtitle="Sleep, steps, water and mood, with a daily score and streaks."
      />
      <Suspense fallback={<div className="h-96" />}>
        <Habits />
      </Suspense>
    </>
  );
}

const MOODS = ["Awful", "Low", "Okay", "Good", "Great"];

async function Habits() {
  await connection();
  const today = todayISO();
  const days = await getDayInputs(today, 28);
  const t = days.get(today)!;
  const { score, parts } = dailyScore(t);
  const last14 = [...days.values()].slice(-14);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle>Today&apos;s score</CardTitle>
          <span className="font-display text-5xl leading-none font-extrabold tabular-nums" data-testid="score">
            {score}
          </span>
        </div>
        <ul className="mt-3 space-y-1 text-sm">
          {parts.map((p) => (
            <li key={p.key} className="flex justify-between">
              <span className={p.points ? "" : "text-muted-foreground"}>
                {p.points ? "✓" : "○"} {p.label}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {p.points}/{p.max}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardTitle>Check in</CardTitle>
        <form
          action={saveHabits}
          className="mt-3 flex flex-wrap items-end gap-2"
        >
          <label className="text-xs text-muted-foreground">
            Sleep (h)
            <Input
              name="sleepH"
              inputMode="decimal"
              defaultValue={t.sleepH ?? ""}
              className="mt-1 w-24"
            />
          </label>
          <label className="text-xs text-muted-foreground">
            Steps
            <Input
              name="steps"
              inputMode="numeric"
              defaultValue={t.steps ?? ""}
              className="mt-1 w-28"
            />
          </label>
          <SubmitButton variant="outline">Save</SubmitButton>
        </form>
        <p className="mt-4 text-xs text-muted-foreground">Mood</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {MOODS.map((label, i) => (
            <form key={label} action={saveHabits}>
              <input type="hidden" name="mood" value={i + 1} />
              <button
                type="submit"
                aria-pressed={t.mood === i + 1}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs",
                  t.mood === i + 1
                    ? "border-brand bg-brand text-white"
                    : "border-border hover:bg-muted",
                )}
              >
                {i + 1} · {label}
              </button>
            </form>
          ))}
        </div>
      </Card>

      <WaterCard waterMl={t.waterMl ?? 0} />

      <Card>
        <CardTitle>Streaks</CardTitle>
        <ul className="mt-3 grid grid-cols-2 gap-3 text-sm">
          {STREAKS.map((s) => {
            const n = streak(days, today, s.ok);
            return (
              <li key={s.key}>
                <p className="font-display text-3xl font-extrabold tabular-nums">{n}</p>
                <p className="text-xs text-muted-foreground">
                  {s.label} · day{n === 1 ? "" : "s"}
                </p>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="lg:col-span-2">
        <CardTitle>Last 14 days</CardTitle>
        <div className="mt-3 flex h-32 items-end gap-1">
          {last14.map((d) => {
            const s = dailyScore(d).score;
            return (
              <div
                key={d.day}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {s}
                </span>
                <div
                  className={cn("w-full rounded-t", scoreColor(s))}
                  style={{ height: `${Math.max(4, s)}%` }}
                  title={`${formatDay(d.day)}: ${s}`}
                />
                <span className="text-[10px] text-muted-foreground">
                  {d.day.slice(8)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
