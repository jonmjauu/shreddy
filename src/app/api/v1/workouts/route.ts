import { revalidatePath } from "next/cache";
import { api, body, preflight } from "@/lib/api/handler";
import { startWorkout } from "@/lib/services/training";

/** POST { routineId? } → the new (or already running) workout. */
export const POST = api(async (request) => {
  const b = await body<{ routineId?: unknown }>(request).catch(() => ({
    routineId: null,
  }));
  const workout = await startWorkout(
    typeof b.routineId === "string" ? b.routineId : null,
  );
  revalidatePath("/", "layout");
  return { workout };
});
export const OPTIONS = preflight;
