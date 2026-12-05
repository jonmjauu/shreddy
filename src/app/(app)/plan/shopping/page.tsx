import { connection } from "next/server";
import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getShoppingList } from "@/lib/data/plan";
import { cn } from "@/lib/utils";
import {
  addShoppingItem,
  clearChecked,
  moveCheckedToPantry,
  rebuildShoppingList,
  toggleShoppingItem,
} from "../actions";

export default function ShoppingPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Shopping />
    </Suspense>
  );
}

const fmt = (g: number | null) =>
  g === null ? "" : g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${g} g`;

async function Shopping() {
  await connection();
  const items = await getShoppingList();
  const checked = items.filter((i) => i.checked).length;
  return (
    <div className="space-y-4">
      <Card>
        <form action={addShoppingItem} className="flex flex-wrap gap-2">
          <Input
            name="name"
            placeholder="Add an item"
            required
            className="max-w-64"
          />
          <Input
            name="grams"
            inputMode="numeric"
            placeholder="g (optional)"
            className="w-32"
          />
          <SubmitButton variant="outline">Add</SubmitButton>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          Planned meals minus what&apos;s already in your pantry. Tick items as
          you shop, then move them to the pantry.
        </p>
      </Card>
      <Card>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing to buy. Plan your week to fill the list.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((i) => (
              <li key={i.id}>
                <form action={toggleShoppingItem}>
                  <input type="hidden" name="id" value={i.id} />
                  <button
                    type="submit"
                    className="flex w-full items-center gap-3 py-2 text-left text-sm"
                    aria-pressed={i.checked}
                  >
                    <span
                      className={cn(
                        "flex size-5 items-center justify-center rounded border",
                        i.checked
                          ? "border-brand bg-brand text-white"
                          : "border-border",
                      )}
                    >
                      {i.checked ? "✓" : ""}
                    </span>
                    <span
                      className={cn(
                        "flex-1",
                        i.checked && "text-muted-foreground line-through",
                      )}
                    >
                      {i.name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {fmt(i.grams)}
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {checked > 0 && (
            <>
              <form action={moveCheckedToPantry}>
                <Button type="submit">Move {checked} ticked to pantry</Button>
              </form>
              <form action={clearChecked}>
                <Button type="submit" variant="ghost">
                  Remove ticked
                </Button>
              </form>
            </>
          )}
          <form action={rebuildShoppingList}>
            <Button type="submit" variant="outline">
              Rebuild from plan
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
