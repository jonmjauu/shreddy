"use client";

import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { Select } from "@/components/ui/select";
import { generateMealPlan, type PlanState } from "./actions";

export function GenerateForm({
  starts,
  aiConfigured,
  hasPlan,
}: {
  starts: { value: string; label: string }[];
  aiConfigured: boolean;
  hasPlan: boolean;
}) {
  const [state, action] = useActionState<PlanState, FormData>(
    generateMealPlan,
    {},
  );
  return (
    <form action={action} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Select name="start" className="max-w-56" aria-label="Plan starts">
          {starts.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        {aiConfigured && (
          <Select name="useAi" className="max-w-40" aria-label="Planner">
            <option value="on">AI planner</option>
            <option value="off">Built-in rules</option>
          </Select>
        )}
        <SubmitButton pendingText="Planning…">
          <Sparkles className="size-4" />
          {hasPlan ? "Re-plan week" : "Plan my week"}
        </SubmitButton>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.note && <p className="text-sm text-amber-700">{state.note}</p>}
      {state.source && !state.note && (
        <p className="text-sm text-muted-foreground">
          Planned with {state.source === "ai" ? "AI" : "the built-in rules"}.
          Shopping list updated.
        </p>
      )}
    </form>
  );
}
