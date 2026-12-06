"use client";

import { useEffect, useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Ideas } from "@/lib/pantry/ideas";
import { logIdeaMeal } from "@/app/(app)/pantry/actions";
import { saveIdeaAsRecipe } from "@/app/(app)/plan/actions";

/**
 * Fetches ideas from /api/ideas whenever `trigger` changes (e.g. after adding a pantry item),
 * so suggestions update live while the user fills the pantry.
 */
export function IdeasPanel({
  trigger,
  focus,
  mode = "pantry",
  auto = true,
}: {
  trigger: number;
  focus: string | null;
  mode?: "pantry" | "gap";
  auto?: boolean;
}) {
  const [requested, setRequested] = useState(auto ? 1 : 0);
  const key = `${trigger}|${focus}|${mode}|${requested}`;
  const [result, setResult] = useState<{
    key: string;
    ideas: Ideas | null;
    error: string | null;
  }>({ key: "", ideas: null, error: null });
  const loading = requested > 0 && result.key !== key;
  const { ideas, error } = result;

  useEffect(() => {
    if (requested === 0) return;
    const ctrl = new AbortController();
    fetch("/api/ideas", {
      method: "POST",
      body: JSON.stringify({ focus, mode }),
      signal: ctrl.signal,
    })
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)),
      )
      .then((d: Ideas) => setResult({ key, ideas: d, error: null }))
      .catch(
        (e) =>
          e.name !== "AbortError" &&
          setResult((prev) => ({
            key,
            ideas: prev.ideas,
            error: "Couldn't load ideas",
          })),
      );
    return () => ctrl.abort();
  }, [key, focus, mode, requested]);

  if (requested === 0) {
    return (
      <Button variant="outline" onClick={() => setRequested(1)}>
        <Sparkles className="size-4" /> Get ideas
      </Button>
    );
  }

  return (
    <div className="space-y-4" aria-busy={loading}>
      {loading && !ideas && (
        <p className="text-sm text-muted-foreground">Thinking…</p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {ideas && (
        <div className={loading ? "opacity-60 transition-opacity" : ""}>
          {ideas.note && (
            <p className="mb-2 text-xs text-amber-600">{ideas.note}</p>
          )}
          {ideas.pairings.length > 0 && (
            <div>
              <p className="text-sm font-medium">
                {mode === "gap"
                  ? "Fill the gap with"
                  : focus
                    ? `Goes well with ${focus}`
                    : "Goes well with your pantry"}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {ideas.pairings.map((p) => (
                  <li
                    key={p.name}
                    className="rounded-md border border-border px-3 py-1.5 text-sm"
                    title={p.reason}
                  >
                    <span className="font-medium">{p.name}</span>{" "}
                    <span className="text-muted-foreground">
                      {p.grams} g · {p.reason}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ideas.meals.length > 0 && (
            <div className="mt-4 space-y-3">
              <p className="text-sm font-medium">Meal ideas</p>
              {ideas.meals.map((m) => (
                <MealIdea key={m.name} meal={m} />
              ))}
            </div>
          )}
          {ideas.pairings.length === 0 && ideas.meals.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Add a few items to get ideas.
            </p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {ideas.source === "ai"
              ? "Suggested by AI; macros are estimates."
              : "Built-in suggestions; macros are rough estimates."}
          </p>
        </div>
      )}
    </div>
  );
}

function MealIdea({ meal }: { meal: Ideas["meals"][number] }) {
  const [mealType, setMealType] = useState("dinner");
  const [usePantry, setUsePantry] = useState(true);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="rounded-md border border-border p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">{meal.name}</p>
        <p className="text-sm tabular-nums text-muted-foreground">
          {meal.kcal} kcal · P {meal.proteinG} · C {meal.carbsG} · F {meal.fatG}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {meal.ingredients
          .map((i) => `${i.name} ${i.grams} g${i.fromPantry ? " ✓" : ""}`)
          .join(" · ")}
      </p>
      {meal.steps && <p className="mt-1 text-sm">{meal.steps}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {done ? (
          <span className="text-sm text-brand">Logged ✓</span>
        ) : (
          <>
            <Select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="h-9 w-32"
              aria-label="Meal"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </Select>
            <label className="flex items-center gap-1 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={usePantry}
                onChange={(e) => setUsePantry(e.target.checked)}
              />{" "}
              Use up pantry items
            </label>
            <Button
              variant="outline"
              className="h-9"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await logIdeaMeal({
                    meal,
                    mealType: mealType as "dinner",
                    usePantry,
                  });
                  setDone(true);
                })
              }
            >
              {pending ? "Logging…" : "Log today"}
            </Button>
          </>
        )}
        {saved ? (
          <span className="text-sm text-brand">Saved to recipes ✓</span>
        ) : (
          <Button
            variant="ghost"
            className="h-9"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await saveIdeaAsRecipe(meal);
                setSaved(true);
              })
            }
          >
            Save as recipe
          </Button>
        )}
      </div>
    </div>
  );
}
