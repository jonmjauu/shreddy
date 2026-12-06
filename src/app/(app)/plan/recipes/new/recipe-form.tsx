"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createRecipe, type RecipeState } from "../../actions";

export function RecipeForm() {
  const [state, action] = useActionState<RecipeState, FormData>(
    createRecipe,
    {},
  );
  const [rows, setRows] = useState([0, 1, 2]);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name" htmlFor="name">
          <Input id="name" name="name" placeholder="e.g. Beef chili" required />
        </Field>
        <Field label="Servings" htmlFor="servings">
          <Input
            id="servings"
            name="servings"
            inputMode="decimal"
            defaultValue="4"
          />
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Ingredients</p>
        {rows.map((key, i) => (
          <div key={key} className="flex gap-2">
            <Input
              name="itemName"
              placeholder="Ingredient (e.g. beef mince)"
              aria-label={`Ingredient ${i + 1}`}
              className="max-w-72"
            />
            <Input
              name="itemGrams"
              inputMode="numeric"
              placeholder="g"
              aria-label={`Grams ${i + 1}`}
              className="w-24"
            />
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          onClick={() => setRows((r) => [...r, Math.max(...r) + 1])}
        >
          + Add ingredient
        </Button>
        <p className="text-xs text-muted-foreground">
          Nutrition comes from your saved foods or the built-in food list. Use
          names like &quot;chicken breast&quot; or &quot;rice&quot;.
        </p>
      </div>
      <Field label="Steps (optional)" htmlFor="steps">
        <textarea
          id="steps"
          name="steps"
          rows={3}
          className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm"
        />
      </Field>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <SubmitButton>Save recipe</SubmitButton>
    </form>
  );
}
