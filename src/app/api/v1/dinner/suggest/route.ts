import { ApiError } from "@/lib/api/auth";
import { api, body, preflight } from "@/lib/api/handler";
import { isDay } from "@/lib/dates";
import { DinnerError, suggestDinner } from "@/lib/services/dinner";

/** POST { text: "300 g entrecôte", reserveKcal?, day? } → main, side options and a sized plate. */
export const POST = api(async (request) => {
  const b = await body<{ text?: unknown; reserveKcal?: unknown; day?: unknown }>(request);
  try {
    return await suggestDinner({
      text: String(b.text ?? ""),
      reserveKcal: Math.min(1500, Math.max(0, Number(b.reserveKcal) || 0)),
      day: typeof b.day === "string" && isDay(b.day) ? b.day : undefined,
    });
  } catch (e) {
    if (e instanceof DinnerError) throw new ApiError(400, e.message);
    throw e;
  }
});
export const OPTIONS = preflight;
