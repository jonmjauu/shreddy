"use client";

import { useActionState, useRef, useEffect } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { IdeasPanel } from "@/components/ideas-panel";
import { addPantryItem, type AddState } from "./actions";

/** Add form + live ideas: every added item refreshes the suggestions, focused on that item. */
export function PantryEditor() {
  const [state, action] = useActionState<AddState, FormData>(addPantryItem, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.added) form.current?.reset();
  }, [state.added]);

  return (
    <>
      <Card>
        <CardTitle>Add what you have</CardTitle>
        <form
          ref={form}
          action={action}
          className="mt-3 flex flex-wrap items-end gap-2"
        >
          <div className="min-w-48 flex-1 space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium">
              Food
            </label>
            <Input
              id="name"
              name="name"
              placeholder="e.g. entrecôte"
              required
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="grams" className="block text-sm font-medium">
              Amount (g)
            </label>
            <Input
              id="grams"
              name="grams"
              inputMode="decimal"
              placeholder="300"
              className="w-24"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="expiresOn" className="block text-sm font-medium">
              Best before
            </label>
            <Input
              id="expiresOn"
              name="expiresOn"
              type="date"
              className="w-40"
            />
          </div>
          <SubmitButton pendingText="Adding…">Add</SubmitButton>
        </form>
        {state.error && (
          <p className="mt-2 text-sm text-red-600">{state.error}</p>
        )}
      </Card>
      <Card>
        <CardTitle>Ideas</CardTitle>
        <div className="mt-3">
          <IdeasPanel
            trigger={state.added?.at ?? 0}
            focus={state.added?.name ?? null}
          />
        </div>
      </Card>
    </>
  );
}
