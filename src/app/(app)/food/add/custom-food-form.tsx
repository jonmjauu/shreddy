"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createCustomFood, type CustomFoodState } from "../actions";

export function CustomFoodForm({ day, meal }: { day: string; meal: string }) {
  const [state, action] = useActionState<CustomFoodState, FormData>(
    createCustomFood,
    {},
  );
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="meal" value={meal} />
      <div className="sm:col-span-2">
        <Field label="Name *" htmlFor="cf-name">
          <Input id="cf-name" name="name" required />
        </Field>
      </div>
      <Field label="Brand" htmlFor="cf-brand">
        <Input id="cf-brand" name="brand" />
      </Field>
      <Field label="kcal per 100 g *" htmlFor="cf-kcal">
        <Input id="cf-kcal" name="kcal" inputMode="decimal" required />
      </Field>
      <Field label="Protein g / 100 g *" htmlFor="cf-p">
        <Input id="cf-p" name="proteinG" inputMode="decimal" required />
      </Field>
      <Field label="Carbs g / 100 g *" htmlFor="cf-c">
        <Input id="cf-c" name="carbsG" inputMode="decimal" required />
      </Field>
      <Field label="Fat g / 100 g *" htmlFor="cf-f">
        <Input id="cf-f" name="fatG" inputMode="decimal" required />
      </Field>
      <Field label="Fiber g / 100 g" htmlFor="cf-fib">
        <Input id="cf-fib" name="fiberG" inputMode="decimal" />
      </Field>
      <Field
        label="Log now (g)"
        htmlFor="cf-g"
        hint="Leave empty to only save it."
      >
        <Input id="cf-g" name="grams" inputMode="decimal" />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-3">
        <SubmitButton>Save food</SubmitButton>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </div>
    </form>
  );
}
