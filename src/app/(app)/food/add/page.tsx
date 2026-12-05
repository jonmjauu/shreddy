import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getRecentFoods, MEALS, searchFoods } from "@/lib/data/food";
import { isDay, todayISO } from "@/lib/dates";
import { lookupBarcode, type FoodResult } from "@/lib/food/sources";
import { getStore } from "@/lib/storage";
import type { Meal } from "@/lib/storage/types";
import { AddFoodRow } from "./add-food-row";
import { BarcodeScanner } from "./barcode-scanner";
import { CustomFoodForm } from "./custom-food-form";
import { PhotoEstimate } from "./photo-estimate";
import { isAiConfigured } from "@/lib/ai/openrouter";

const SOURCE_LABEL = {
  off: "Open Food Facts",
  usda: "USDA",
  custom: "Your food",
} as const;

type Params = { day: string; meal: Meal; q: string; barcode: string };

export default function AddFoodPage({ searchParams }: PageProps<"/food/add">) {
  return (
    <>
      <PageHeader
        title="Add food"
        subtitle="Search, scan a barcode, or create your own."
      />
      <Suspense fallback={<div className="h-96" />}>
        <AddFood searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AddFood({
  searchParams,
}: {
  searchParams: PageProps<"/food/add">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) =>
    (Array.isArray(v) ? v[0] : v) ?? "";
  const today = todayISO();
  const p: Params = {
    day: isDay(one(sp.day)) && one(sp.day) <= today ? one(sp.day) : today,
    meal: (MEALS.find((m) => m.id === one(sp.meal))?.id ?? "snack") as Meal,
    q: one(sp.q).trim().slice(0, 100),
    barcode: one(sp.barcode).trim(),
  };

  return (
    <div className="space-y-4">
      <Link
        href={`/food?day=${p.day}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" /> Back to{" "}
        {p.day === today ? "today" : p.day}
      </Link>

      <Card>
        <form className="flex gap-2" action="/food/add">
          <input type="hidden" name="day" value={p.day} />
          <input type="hidden" name="meal" value={p.meal} />
          <Input
            name="q"
            defaultValue={p.q}
            placeholder="Search foods, e.g. greek yogurt"
            autoFocus={!p.barcode}
          />
          <Button type="submit">
            <Search className="size-4" /> Search
          </Button>
        </form>
        <div className="mt-4">
          <BarcodeScanner day={p.day} meal={p.meal} />
        </div>
      </Card>

      {p.barcode ? (
        <Suspense fallback={<Card>Looking up {p.barcode}…</Card>}>
          <BarcodeResult p={p} />
        </Suspense>
      ) : p.q ? (
        <Suspense fallback={<Card>Searching…</Card>}>
          <SearchResults p={p} />
        </Suspense>
      ) : (
        <Suspense>
          <RecentFoods p={p} />
        </Suspense>
      )}

      <Card>
        <CardTitle>Estimate from a photo</CardTitle>
        <div className="mt-3">
          <PhotoEstimate day={p.day} meal={p.meal} enabled={isAiConfigured()} />
        </div>
      </Card>

      <Card>
        <details>
          <summary className="cursor-pointer text-base font-semibold">
            Create a custom food
          </summary>
          <div className="mt-4">
            <CustomFoodForm day={p.day} meal={p.meal} />
          </div>
        </details>
      </Card>
    </div>
  );
}

function ResultRow({
  r,
  localId,
  p,
}: {
  r: FoodResult;
  localId: string | null;
  p: Params;
}) {
  return (
    <AddFoodRow
      name={r.name}
      brand={r.brand}
      sourceLabel={SOURCE_LABEL[r.source]}
      per100={r}
      defaultGrams={r.servingG ?? 100}
      servingG={r.servingG}
      day={p.day}
      meal={p.meal}
      foodId={localId ?? undefined}
      foodJson={localId ? undefined : JSON.stringify(r)}
    />
  );
}

async function SearchResults({ p }: { p: Params }) {
  const { hits, errors } = await searchFoods(p.q);
  return (
    <Card>
      <CardTitle>Results for “{p.q}”</CardTitle>
      {errors.map((e) => (
        <p key={e} className="mt-2 text-xs text-amber-600">
          {e}; showing what&apos;s available.
        </p>
      ))}
      {hits.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          No matches. Try another word, or create a custom food below.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {hits.map((h, i) => (
            <ResultRow
              key={`${h.source}-${h.externalId ?? h.localId ?? i}`}
              r={h}
              localId={h.localId}
              p={p}
            />
          ))}
        </div>
      )}
    </Card>
  );
}

async function BarcodeResult({ p }: { p: Params }) {
  const local = (await getStore().list("foods", { barcode: p.barcode }))[0];
  let result: FoodResult | null = local ? { ...local, servingG: null } : null;
  let error: string | null = null;
  if (!result) {
    try {
      result = await lookupBarcode(p.barcode);
    } catch {
      error = "Open Food Facts is unreachable right now.";
    }
  }
  return (
    <Card>
      <CardTitle>Barcode {p.barcode}</CardTitle>
      {result ? (
        <ResultRow r={result} localId={local?.id ?? null} p={p} />
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {error ?? "Not found."} You can add it as a custom food below.
        </p>
      )}
    </Card>
  );
}

async function RecentFoods({ p }: { p: Params }) {
  const recent = await getRecentFoods();
  if (recent.length === 0) return null;
  return (
    <Card>
      <CardTitle>Recent</CardTitle>
      <div className="divide-y divide-border">
        {recent.map(({ food, lastGrams }) => (
          <AddFoodRow
            key={food.id}
            name={food.name}
            brand={food.brand}
            sourceLabel={SOURCE_LABEL[food.source]}
            per100={food}
            defaultGrams={lastGrams}
            servingG={null}
            day={p.day}
            meal={p.meal}
            foodId={food.id}
          />
        ))}
      </div>
    </Card>
  );
}
