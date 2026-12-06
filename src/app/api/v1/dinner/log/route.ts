import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/auth";
import { api, body, preflight } from "@/lib/api/handler";
import { isDay } from "@/lib/dates";
import { DinnerError, logDinner } from "@/lib/services/dinner";

/** POST { parts: [{ food, grams }], day? } → logs the plate as dinner. */
export const POST = api(async (request) => {
  const b = await body<{ parts?: unknown; day?: unknown }>(request);
  if (!Array.isArray(b.parts)) throw new ApiError(400, "Missing parts");
  try {
    const logs = await logDinner({
      parts: b.parts as { food: unknown; grams: number }[],
      day: typeof b.day === "string" && isDay(b.day) ? b.day : undefined,
    });
    revalidatePath("/", "layout");
    return { logs };
  } catch (e) {
    if (e instanceof DinnerError) throw new ApiError(400, e.message);
    throw e;
  }
});
export const OPTIONS = preflight;
