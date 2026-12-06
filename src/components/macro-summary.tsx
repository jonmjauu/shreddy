import type { Macros } from "@/lib/nutrition/totals";
import type { Goal } from "@/lib/storage/types";
import { cn } from "@/lib/utils";

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

const PLATES = [
  { key: "proteinG", label: "Protein", kcalPerG: 4, cls: "bg-protein" },
  { key: "carbsG", label: "Carbs", kcalPerG: 4, cls: "bg-carbs" },
  { key: "fatG", label: "Fat", kcalPerG: 9, cls: "bg-fat" },
] as const;

/**
 * The day's food as a loaded barbell sleeve. Each plate is one macro, its width the
 * calories that macro brought in; the collar marks the calorie target. Empty sleeve
 * is what's left to eat. Over target, plates run past the collar.
 */
function Barbell({ totals, target }: { totals: Macros; target: number }) {
  const scale = Math.max(target, totals.kcal, 1);
  const macroKcal = PLATES.map((p) => totals[p.key] * p.kcalPerG);
  const macroSum = macroKcal.reduce((a, b) => a + b, 0);
  const loaded = totals.kcal / scale;
  const collar = target / scale;
  return (
    <div
      role="img"
      aria-label={`${fmt(totals.kcal)} of ${fmt(target)} kcal eaten`}
      className="flex h-16 items-center sm:h-20"
    >
      {/* Shaft and inner collar */}
      <div className="h-2 w-5 shrink-0 rounded-l-sm bg-bar sm:w-8" />
      <div className="h-9 w-2 shrink-0 rounded-[2px] bg-foreground/80 sm:h-11 sm:w-2.5" />
      <div className="relative h-full flex-1">
        <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-r-sm bg-bar" />
        <div
          className="absolute inset-y-0 left-0.5 flex gap-0.5"
          style={{ width: `calc(${loaded * 100}% - 2px)` }}
        >
          {macroSum > 0 &&
            PLATES.map((p, i) =>
              macroKcal[i] > 0 ? (
                <div
                  key={p.key}
                  className={cn(
                    "plate min-w-1 rounded-[3px] shadow-[inset_-3px_0_0_rgb(0_0_0/0.18)]",
                    p.cls,
                  )}
                  style={{
                    flexBasis: `${(macroKcal[i] / macroSum) * 100}%`,
                    animationDelay: `${i * 90}ms`,
                  }}
                />
              ) : null,
            )}
        </div>
        {/* Target collar */}
        <div
          className="absolute top-1/2 h-7 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-[2px] bg-foreground ring-2 ring-background sm:h-8"
          style={{ left: `${collar * 100}%` }}
        />
      </div>
    </div>
  );
}

export function MacroSummary({
  totals,
  goal,
}: {
  totals: Macros;
  goal: Goal | null;
}) {
  if (!goal) {
    return (
      <p className="text-sm text-muted-foreground">
        {fmt(totals.kcal)} kcal, {totals.proteinG} g protein, {totals.carbsG} g
        carbs and {totals.fatG} g fat so far.{" "}
        <a href="/onboarding" className="text-brand underline">
          Set a goal
        </a>{" "}
        to get targets.
      </p>
    );
  }
  const left = goal.kcalTarget - totals.kcal;
  const targets = {
    proteinG: goal.proteinG,
    carbsG: goal.carbsG,
    fatG: goal.fatG,
  };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <p className="flex items-baseline gap-3">
          <span className="font-display text-7xl leading-[0.85] font-extrabold tabular-nums sm:text-8xl">
            {fmt(Math.abs(left))}
          </span>
          <span className="text-lg font-medium text-muted-foreground">
            {left >= 0 ? "kcal left" : "kcal over"}
          </span>
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {fmt(totals.kcal)} of {fmt(goal.kcalTarget)} kcal eaten
        </p>
      </div>
      <div className="mt-4">
        <Barbell totals={totals} target={goal.kcalTarget} />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-4">
        {PLATES.map((p) => {
          const value = totals[p.key];
          const target = targets[p.key];
          return (
            <div key={p.key} className="flex gap-2.5">
              <span
                aria-hidden
                className={cn("mt-1 h-8 w-1.5 shrink-0 rounded-[2px]", p.cls)}
              />
              <div>
                <dt className="text-sm text-muted-foreground">{p.label}</dt>
                <dd className="font-display text-2xl leading-tight font-bold tabular-nums">
                  {fmt(value)}
                  <span className="text-base font-semibold text-muted-foreground">
                    {" "}
                    / {fmt(target)} g
                  </span>
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
