"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { enqueue, flush, localDay, type NewOp } from "@/lib/offline/queue";

const num = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").replace(",", "."));
  return String(v ?? "").trim() !== "" && Number.isFinite(n) ? n : null;
};

export function QuickLog({
  exercises,
}: {
  exercises: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);

  const log = async (op: NewOp, what: string) => {
    enqueue(op);
    const res = await flush();
    setStatus(
      res === "synced"
        ? `${what} saved.`
        : `${what} saved on this device; it syncs when you're back online.`,
    );
    if (res === "synced") router.refresh();
  };

  const onSubmit =
    (build: (f: FormData) => [NewOp, string] | null) =>
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const made = build(new FormData(form));
      if (!made) return setStatus("Check the numbers and try again.");
      form.reset();
      void log(...made);
    };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {status && (
        <p role="status" className="text-sm text-brand lg:col-span-2">
          {status}
        </p>
      )}

      <Card>
        <CardTitle>Weight</CardTitle>
        <form
          className="mt-3 flex gap-2"
          onSubmit={onSubmit((f) => {
            const kg = num(f.get("kg"));
            return kg && kg >= 20 && kg <= 400
              ? [{ kind: "weight", day: localDay(), kg }, "Weight"]
              : null;
          })}
        >
          <Input
            name="kg"
            inputMode="decimal"
            placeholder="kg"
            className="w-28"
            aria-label="Weight in kg"
          />
          <Button type="submit">Log</Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Water</CardTitle>
        <div className="mt-3 flex gap-2">
          {[250, 500].map((ml) => (
            <Button
              key={ml}
              variant="outline"
              onClick={() =>
                log({ kind: "water", day: localDay(), ml }, `${ml} ml water`)
              }
            >
              +{ml} ml
            </Button>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Food</CardTitle>
        <form
          className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
          onSubmit={onSubmit((f) => {
            const name = String(f.get("name") ?? "").trim();
            const kcal = num(f.get("kcal"));
            if (!name || kcal === null || kcal < 0 || kcal > 10000) return null;
            return [
              {
                kind: "food",
                day: localDay(),
                meal: (f.get("meal") as "lunch") ?? "snack",
                name: name.slice(0, 255),
                grams: num(f.get("grams")) ?? 0,
                kcal,
                proteinG: num(f.get("protein")) ?? 0,
                carbsG: num(f.get("carbs")) ?? 0,
                fatG: num(f.get("fat")) ?? 0,
              },
              name,
            ];
          })}
        >
          <Input
            name="name"
            placeholder="What did you eat?"
            className="col-span-2 sm:col-span-3"
            aria-label="Food"
            required
          />
          <Input
            name="kcal"
            inputMode="numeric"
            placeholder="kcal"
            aria-label="Calories"
            required
          />
          <Input
            name="protein"
            inputMode="decimal"
            placeholder="Protein g"
            aria-label="Protein"
          />
          <Input
            name="carbs"
            inputMode="decimal"
            placeholder="Carbs g"
            aria-label="Carbs"
          />
          <Input
            name="fat"
            inputMode="decimal"
            placeholder="Fat g"
            aria-label="Fat"
          />
          <Input
            name="grams"
            inputMode="numeric"
            placeholder="Grams"
            aria-label="Grams"
          />
          <Select name="meal" defaultValue="snack" aria-label="Meal">
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </Select>
          <Button type="submit" className="col-span-2 sm:col-span-3">
            Log food
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Set</CardTitle>
        <p className="text-xs text-muted-foreground">
          Goes into your running workout, or a &quot;Logged offline&quot;
          workout for today.
        </p>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={onSubmit((f) => {
            const reps = num(f.get("reps"));
            const exerciseId = String(f.get("exerciseId") ?? "");
            const ex = exercises.find((e) => e.id === exerciseId);
            if (!ex || !reps || reps < 1 || reps > 500) return null;
            const weightKg = num(f.get("weightKg"));
            return [
              {
                kind: "set",
                at: new Date().toISOString(),
                exerciseId,
                reps: Math.round(reps),
                weightKg,
              },
              `${ex.name} ${weightKg ? `${weightKg} kg × ` : ""}${reps}`,
            ];
          })}
        >
          <Select
            name="exerciseId"
            className="max-w-56"
            aria-label="Exercise"
            defaultValue={exercises[0]?.id}
          >
            {exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
          <Input
            name="weightKg"
            inputMode="decimal"
            placeholder="kg"
            className="w-20"
            aria-label="Weight"
          />
          <Input
            name="reps"
            inputMode="numeric"
            placeholder="reps"
            className="w-20"
            aria-label="Reps"
            required
          />
          <Button type="submit">Log set</Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Sleep, steps and mood</CardTitle>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={onSubmit((f) => {
            const sleepH = num(f.get("sleepH"));
            const steps = num(f.get("steps"));
            const mood = num(f.get("mood"));
            if (sleepH === null && steps === null && mood === null) return null;
            return [
              { kind: "habit", day: localDay(), sleepH, steps, mood },
              "Check-in",
            ];
          })}
        >
          <Input
            name="sleepH"
            inputMode="decimal"
            placeholder="Sleep h"
            className="w-24"
            aria-label="Sleep hours"
          />
          <Input
            name="steps"
            inputMode="numeric"
            placeholder="Steps"
            className="w-28"
            aria-label="Steps"
          />
          <Select
            name="mood"
            defaultValue=""
            className="w-32"
            aria-label="Mood"
          >
            <option value="">Mood…</option>
            {["Awful", "Low", "Okay", "Good", "Great"].map((m, i) => (
              <option key={m} value={i + 1}>
                {i + 1} · {m}
              </option>
            ))}
          </Select>
          <Button type="submit">Save</Button>
        </form>
      </Card>
    </div>
  );
}
