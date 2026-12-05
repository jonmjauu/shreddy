import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/auth";
import { api, body, preflight } from "@/lib/api/handler";
import { logSet } from "@/lib/services/training";

/** POST { exerciseId, reps, weightKg?, rpe?, isWarmup? } → { set, prs, restSeconds }. */
export const POST = api<{ id: string }>(async (request, { id }) => {
  const b = await body<Record<string, unknown>>(request);
  const reps = Number(b.reps);
  const weightKg =
    b.weightKg == null || b.weightKg === "" ? null : Number(b.weightKg);
  const rpe = b.rpe == null || b.rpe === "" ? null : Number(b.rpe);
  if (typeof b.exerciseId !== "string")
    throw new ApiError(400, "Missing exercise");
  if (!(reps >= 1 && reps <= 500))
    throw new ApiError(400, "Reps must be 1–500");
  if (weightKg !== null && !(weightKg >= 0 && weightKg <= 1000))
    throw new ApiError(400, "Weight must be 0–1000 kg");
  if (rpe !== null && !(rpe >= 1 && rpe <= 10))
    throw new ApiError(400, "RPE must be 1–10");
  const res = await logSet({
    workoutId: id,
    exerciseId: b.exerciseId,
    reps: Math.round(reps),
    weightKg,
    rpe,
    isWarmup: b.isWarmup === true,
  });
  revalidatePath("/", "layout");
  return res;
});
export const OPTIONS = preflight;
