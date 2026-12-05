import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getRecipes } from "@/lib/data/recipes";
import { deleteRecipe, logRecipe } from "../actions";

export default function RecipesPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Recipes />
    </Suspense>
  );
}

const r = Math.round;

async function Recipes() {
  await connection();
  const recipes = await getRecipes();
  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <p className="text-sm text-muted-foreground">
          Saved recipes are used by the week planner. Save pantry ideas with one
          tap from the Pantry page.
        </p>
        <Link
          href="/plan/recipes/new"
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand"
        >
          <Plus className="size-4" /> New recipe
        </Link>
      </div>
      {recipes.length === 0 && (
        <Card className="text-sm text-muted-foreground">No recipes yet.</Card>
      )}
      {recipes.map((rec) => (
        <Card key={rec.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <CardTitle>{rec.name}</CardTitle>
            <span className="text-xs tabular-nums text-muted-foreground">
              Per serving: {r(rec.perServing.kcal)} kcal ·{" "}
              {r(rec.perServing.proteinG)} g P · {r(rec.perServing.carbsG)} g C
              · {r(rec.perServing.fatG)} g F · {rec.servings} serving
              {rec.servings === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {rec.items.map((i) => `${i.name} ${i.grams} g`).join(", ")}
          </p>
          {rec.steps && <p className="mt-2 text-sm">{rec.steps}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <form
              action={logRecipe}
              className="flex flex-wrap items-center gap-2"
            >
              <input type="hidden" name="id" value={rec.id} />
              <Input
                name="servings"
                inputMode="decimal"
                defaultValue="1"
                className="w-20"
                aria-label="Servings"
              />
              <Select
                name="meal"
                defaultValue="dinner"
                className="w-32"
                aria-label="Meal"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </Select>
              <Button type="submit" variant="outline">
                Log
              </Button>
            </form>
            <form action={deleteRecipe} className="ml-auto">
              <input type="hidden" name="id" value={rec.id} />
              <button
                type="submit"
                className="text-xs text-muted-foreground hover:text-red-600"
              >
                Delete
              </button>
            </form>
          </div>
        </Card>
      ))}
    </div>
  );
}
