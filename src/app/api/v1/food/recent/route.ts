import { api, preflight } from "@/lib/api/handler";
import { getRecentFoods } from "@/lib/data/food";

export const GET = api(async () => ({ recent: await getRecentFoods(12) }));
export const OPTIONS = preflight;
