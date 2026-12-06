import { api, preflight, query } from "@/lib/api/handler";
import { searchFoods } from "@/lib/data/food";

export const GET = api(async (request) => {
  const q = (query(request).get("q") ?? "").trim().slice(0, 100);
  return q.length < 2 ? { hits: [], errors: [] } : searchFoods(q);
});
export const OPTIONS = preflight;
