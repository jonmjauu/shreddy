import { ApiError } from "@/lib/api/auth";
import { api, body, preflight } from "@/lib/api/handler";
import { isDay } from "@/lib/dates";
import { DinnerError, replanDinner } from "@/lib/services/dinner";

/** POST { main, mainGrams, sides, reserveKcal?, day? } → the plate re-sized for those sides. */
export const POST = api(async (request) => {
  const b = await body<Record<string, unknown>>(request);
  try {
    return await replanDinner({
      main: b.main,
      mainGrams: typeof b.mainGrams === "number" ? b.mainGrams : null,
      sides: Array.isArray(b.sides) ? b.sides : [],
      reserveKcal: Math.min(1500, Math.max(0, Number(b.reserveKcal) || 0)),
      day: typeof b.day === "string" && isDay(b.day) ? b.day : undefined,
    });
  } catch (e) {
    if (e instanceof DinnerError) throw new ApiError(400, e.message);
    throw e;
  }
});
export const OPTIONS = preflight;
