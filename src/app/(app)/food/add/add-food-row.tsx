"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { portion } from "@/lib/nutrition/totals";
import type { Meal } from "@/lib/storage/types";
import { logFood } from "../actions";

type Props = {
  name: string;
  brand: string | null;
  sourceLabel: string;
  per100: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  defaultGrams: number;
  servingG: number | null;
  day: string;
  meal: Meal;
  /** Either a saved food id, or the external result as JSON. */
  foodId?: string;
  foodJson?: string;
};

export function AddFoodRow(p: Props) {
  const [grams, setGrams] = useState(String(p.defaultGrams));
  const g = Number(grams.replace(",", "."));
  const preview = Number.isFinite(g) && g > 0 ? portion(p.per100, g) : null;

  return (
    <form action={logFood} className="flex flex-wrap items-center gap-3 py-3">
      <input type="hidden" name="day" value={p.day} />
      {p.foodId && <input type="hidden" name="foodId" value={p.foodId} />}
      {p.foodJson && <input type="hidden" name="food" value={p.foodJson} />}
      <div className="min-w-0 flex-1 basis-56">
        <p className="truncate text-sm font-medium">
          {p.name}
          {p.brand && (
            <span className="font-normal text-muted-foreground">
              {" "}
              · {p.brand}
            </span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {p.per100.kcal} kcal / 100 g · P {p.per100.proteinG} · C{" "}
          {p.per100.carbsG} · F {p.per100.fatG} · {p.sourceLabel}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Input
          name="grams"
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
          inputMode="decimal"
          className="w-20"
          aria-label="Grams"
        />
        <span className="text-sm text-muted-foreground">g</span>
        {p.servingG && (
          <button
            type="button"
            className="text-xs text-brand"
            onClick={() => setGrams(String(p.servingG))}
          >
            1 serving
          </button>
        )}
      </div>
      <Select
        name="meal"
        defaultValue={p.meal}
        className="w-32"
        aria-label="Meal"
      >
        <option value="breakfast">Breakfast</option>
        <option value="lunch">Lunch</option>
        <option value="dinner">Dinner</option>
        <option value="snack">Snack</option>
      </Select>
      <span className="w-16 text-right text-sm tabular-nums">
        {preview ? `${preview.kcal} kcal` : ""}
      </span>
      <SubmitButton pendingText="Adding…">Add</SubmitButton>
    </form>
  );
}
