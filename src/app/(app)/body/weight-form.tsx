"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import { logWeight, type FormState } from "./actions";

/** Weigh-in form. `compact` logs for today only (used on the Today page). */
export function WeightForm({
  today,
  compact = false,
}: {
  today: string;
  compact?: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(logWeight, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      {compact ? (
        <input type="hidden" name="day" value={today} />
      ) : (
        <div className="space-y-1.5">
          <label htmlFor="day" className="block text-sm font-medium">
            Day
          </label>
          <Input
            id="day"
            name="day"
            type="date"
            defaultValue={today}
            max={today}
            className="w-40"
          />
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="weightKg" className="block text-sm font-medium">
          Weight (kg)
        </label>
        <Input
          id="weightKg"
          name="weightKg"
          inputMode="decimal"
          required
          className="w-28"
        />
      </div>
      {!compact && (
        <div className="space-y-1.5">
          <label htmlFor="waistCm" className="block text-sm font-medium">
            Waist (cm, optional)
          </label>
          <Input
            id="waistCm"
            name="waistCm"
            inputMode="decimal"
            className="w-28"
          />
        </div>
      )}
      <SubmitButton>
        {compact ? "Log today's weight" : "Log weight"}
      </SubmitButton>
      {state.error && (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      )}
    </form>
  );
}
