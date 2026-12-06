"use client";

import { useActionState } from "react";
import { Trophy } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { logSet, type LogSetState } from "../../actions";
import { RestTimer } from "./rest-timer";

export function LogSetForm({
  workoutId,
  exerciseId,
  defaults,
}: {
  workoutId: string;
  exerciseId: string;
  defaults: { reps: string; weightKg: string };
}) {
  const [state, action] = useActionState<LogSetState, FormData>(logSet, {});
  return (
    <div className="space-y-2">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="workoutId" value={workoutId} />
        <input type="hidden" name="exerciseId" value={exerciseId} />
        <Input
          name="weightKg"
          inputMode="decimal"
          placeholder="kg"
          defaultValue={defaults.weightKg}
          className="w-20"
          aria-label="Weight in kg"
        />
        <span className="text-sm text-muted-foreground">×</span>
        <Input
          name="reps"
          inputMode="numeric"
          placeholder="reps"
          defaultValue={defaults.reps}
          className="w-20"
          aria-label="Reps"
          required
        />
        <Input
          name="rpe"
          inputMode="decimal"
          placeholder="RPE"
          className="w-20"
          aria-label="RPE (optional)"
        />
        <label className="flex items-center gap-1 text-sm text-muted-foreground">
          <input type="checkbox" name="isWarmup" /> Warm-up
        </label>
        <SubmitButton pendingText="…">Log set</SubmitButton>
      </form>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.prs?.map((pr) => (
        <p
          key={pr.kind}
          className="flex items-center gap-2 rounded-md bg-amber-500/15 px-3 py-2 text-sm font-medium text-amber-700 dark:text-amber-400"
        >
          <Trophy className="size-4" /> New PR! {pr.label}
        </p>
      ))}
      {state.loggedAt && (
        <RestTimer
          key={state.loggedAt}
          startedAt={state.loggedAt}
          seconds={state.restSeconds ?? 90}
        />
      )}
    </div>
  );
}
