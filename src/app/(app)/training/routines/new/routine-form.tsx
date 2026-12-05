"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { createRoutine, type RoutineState } from "../../actions";

type Ex = { id: string; name: string; primaryMuscle: string };

export function RoutineForm({
  exercises,
  muscles,
}: {
  exercises: Ex[];
  muscles: string[];
}) {
  const [state, action] = useActionState<RoutineState, FormData>(
    createRoutine,
    {},
  );
  const [picked, setPicked] = useState<string[]>([]);
  const byId = new Map(exercises.map((e) => [e.id, e]));

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name" htmlFor="name">
          <Input id="name" name="name" placeholder="e.g. Push day" required />
        </Field>
        <Field label="Sets per exercise" htmlFor="targetSets">
          <Input
            id="targetSets"
            name="targetSets"
            inputMode="numeric"
            defaultValue="3"
          />
        </Field>
        <Field label="Reps per set" htmlFor="targetReps">
          <Input
            id="targetReps"
            name="targetReps"
            inputMode="numeric"
            defaultValue="10"
          />
        </Field>
      </div>

      <Select
        aria-label="Add exercise"
        value=""
        onChange={(e) =>
          e.target.value && setPicked((p) => [...p, e.target.value])
        }
        className="max-w-sm"
      >
        <option value="">Add an exercise…</option>
        {muscles.map((m) => (
          <optgroup key={m} label={m}>
            {exercises
              .filter((e) => e.primaryMuscle === m && !picked.includes(e.id))
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
          </optgroup>
        ))}
      </Select>

      <ol className="space-y-1">
        {picked.map((id, i) => (
          <li key={id} className="flex items-center gap-3 text-sm">
            <input type="hidden" name="exerciseId" value={id} />
            <span className="w-5 text-muted-foreground">{i + 1}.</span>
            <span className="flex-1">{byId.get(id)?.name}</span>
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-red-600"
              onClick={() => setPicked((p) => p.filter((x) => x !== id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ol>

      <div className="flex items-center gap-3">
        <SubmitButton>Save routine</SubmitButton>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </div>
    </form>
  );
}
