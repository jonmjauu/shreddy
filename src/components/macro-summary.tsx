import type { Macros } from "@/lib/nutrition/totals";
import type { Goal } from "@/lib/storage/types";
import { cn } from "@/lib/utils";

function Ring({ value, target }: { value: number; target: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const over = value > target;
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-36 -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          className="stroke-muted"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className={over ? "stroke-amber-500" : "stroke-brand"}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tabular-nums">
          {Math.abs(target - value)}
        </span>
        <span className="text-xs text-muted-foreground">
          {over ? "kcal over" : "kcal left"}
        </span>
      </div>
    </div>
  );
}

function Bar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {value} / {target} g
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-muted">
        <div
          className={cn("h-2 rounded-full", color)}
          style={{ width: `${pct}%` }}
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
        {totals.kcal} kcal · {totals.proteinG} g protein · {totals.carbsG} g
        carbs · {totals.fatG} g fat.{" "}
        <a href="/onboarding" className="text-brand underline">
          Set a goal
        </a>{" "}
        to get targets.
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <Ring value={totals.kcal} target={goal.kcalTarget} />
      <div className="w-full flex-1 space-y-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {totals.kcal}
          </span>{" "}
          of {goal.kcalTarget} kcal eaten
        </p>
        <Bar
          label="Protein"
          value={totals.proteinG}
          target={goal.proteinG}
          color="bg-rose-500"
        />
        <Bar
          label="Carbs"
          value={totals.carbsG}
          target={goal.carbsG}
          color="bg-amber-500"
        />
        <Bar
          label="Fat"
          value={totals.fatG}
          target={goal.fatG}
          color="bg-sky-500"
        />
      </div>
    </div>
  );
}
