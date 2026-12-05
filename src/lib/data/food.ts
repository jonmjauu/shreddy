import "server-only";
import { getStore } from "@/lib/storage";
import type { Food, FoodLog, Meal } from "@/lib/storage/types";
import { searchExternal, type FoodResult } from "@/lib/food/sources";

export const MEALS: { id: Meal; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snacks" },
];

export async function getFoodLogs(day: string): Promise<FoodLog[]> {
  const logs = await getStore().list("foodLogs", { loggedOn: day });
  return logs.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
}

export async function getFoodLogsBetween(
  from: string,
  to: string,
): Promise<FoodLog[]> {
  // The generic store only filters by equality, so range-filter here. Fine at personal-log scale.
  const logs = await getStore().list("foodLogs");
  return logs.filter((l) => l.loggedOn >= from && l.loggedOn <= to);
}

/** Foods saved locally (custom or used before) whose name or brand contains the query. */
export async function searchLocalFoods(query: string): Promise<Food[]> {
  const q = query.toLowerCase();
  const foods = await getStore().list("foods");
  return foods
    .filter(
      (f) =>
        f.name.toLowerCase().includes(q) || f.brand?.toLowerCase().includes(q),
    )
    .slice(0, 20);
}

/** Most recently logged distinct foods, for one-tap re-logging. */
export async function getRecentFoods(
  limit = 8,
): Promise<{ food: Food; lastGrams: number }[]> {
  const store = getStore();
  const logs = (await store.list("foodLogs")).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1,
  );
  const seen = new Map<string, number>();
  for (const l of logs) {
    if (l.foodId && !seen.has(l.foodId)) seen.set(l.foodId, l.grams);
    if (seen.size >= limit) break;
  }
  const out: { food: Food; lastGrams: number }[] = [];
  for (const [id, grams] of seen) {
    const food = await store.get("foods", id);
    if (food) out.push({ food, lastGrams: grams });
  }
  return out;
}

export type SearchHit = FoodResult & { localId: string | null };

export async function searchFoods(
  query: string,
): Promise<{ hits: SearchHit[]; errors: string[] }> {
  const [local, external] = await Promise.all([
    searchLocalFoods(query),
    searchExternal(query),
  ]);
  const known = new Set(local.map((f) => `${f.source}:${f.externalId}`));
  const hits: SearchHit[] = [
    ...local.map((f) => ({ ...f, servingG: null, localId: f.id })),
    ...external.results
      .filter((r) => !known.has(`${r.source}:${r.externalId}`))
      .map((r) => ({ ...r, localId: null })),
  ];
  return { hits, errors: external.errors };
}

/** Saves an external result to the local foods table (once) so logs can reference it. */
export async function upsertFood(
  result: FoodResult,
  newId: () => string,
  now: string,
): Promise<Food> {
  const store = getStore();
  if (result.externalId) {
    const existing = (
      await store.list("foods", {
        source: result.source,
        externalId: result.externalId,
      })
    )[0];
    if (existing) return existing;
  }
  const { servingG: _s, ...rest } = result;
  void _s;
  return store.put("foods", { id: newId(), ...rest, createdAt: now });
}
