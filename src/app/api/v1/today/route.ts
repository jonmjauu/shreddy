import { api, preflight, query } from "@/lib/api/handler";
import { isDay } from "@/lib/dates";
import { getTodaySummary } from "@/lib/services/today";

export const GET = api(async (request) => {
  const day = query(request).get("day");
  return getTodaySummary(day && isDay(day) ? day : undefined);
});
export const OPTIONS = preflight;
