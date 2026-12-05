import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { WaterCard } from "@/components/water-card";
import { getHabit, getWeights } from "@/lib/data/body";
import { formatDay, todayISO } from "@/lib/dates";
import { movingAverage } from "@/lib/trend";
import { deleteWeight } from "./actions";
import { WeightForm } from "./weight-form";

export default function BodyPage() {
  return (
    <>
      <PageHeader
        title="Body"
        subtitle="Weigh in daily; the 7-day average shows the real trend."
      />
      <Suspense fallback={<div className="h-64" />}>
        <BodyContent />
      </Suspense>
    </>
  );
}

async function BodyContent() {
  await connection();
  const today = todayISO();
  const [weights, habit] = await Promise.all([getWeights(), getHabit(today)]);
  const withAvg = movingAverage(
    weights.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    7,
  );
  const byDay = new Map(weights.map((w) => [w.measuredOn, w]));
  const recent = withAvg.slice(-14).reverse();

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        <Card>
          <CardTitle>Log a weigh-in</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Same time each day, ideally in the morning.
          </p>
          <div className="mt-4">
            <WeightForm today={today} />
          </div>
        </Card>
        <Card>
          <CardTitle>Recent weigh-ins</CardTitle>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No weigh-ins yet.
            </p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-1 font-normal">Day</th>
                  <th className="py-1 text-right font-normal">Weight</th>
                  <th className="py-1 text-right font-normal">7-day avg</th>
                  <th className="py-1 text-right font-normal">Waist</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recent.map((p) => {
                  const row = byDay.get(p.day)!;
                  return (
                    <tr key={p.day} className="border-t border-border">
                      <td className="py-2">{formatDay(p.day)}</td>
                      <td className="py-2 text-right tabular-nums">
                        {p.value.toFixed(1)} kg
                      </td>
                      <td className="py-2 text-right font-medium tabular-nums">
                        {p.avg.toFixed(1)} kg
                      </td>
                      <td className="py-2 text-right tabular-nums text-muted-foreground">
                        {row.waistCm ? `${row.waistCm} cm` : ""}
                      </td>
                      <td className="py-2 text-right">
                        <form action={deleteWeight}>
                          <input type="hidden" name="id" value={row.id} />
                          <button
                            type="submit"
                            className="text-xs text-muted-foreground hover:text-red-600"
                          >
                            Delete
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Progress photos</CardTitle>
          <p className="text-sm text-muted-foreground">
            Private photos next to your weight and waist, with before and after.
          </p>
        </div>
        <Link href="/body/photos" className="text-sm font-medium text-brand">
          Open photos
        </Link>
      </Card>
      <WaterCard waterMl={habit?.waterMl ?? 0} />
    </div>
  );
}
