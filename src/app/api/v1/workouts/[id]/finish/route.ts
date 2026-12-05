import { revalidatePath } from "next/cache";
import { api, preflight } from "@/lib/api/handler";
import { finishWorkout } from "@/lib/services/training";

export const POST = api<{ id: string }>(async (request, { id }) => {
  const b = (await request.json().catch(() => ({}))) as { notes?: unknown };
  await finishWorkout(
    id,
    typeof b.notes === "string" ? b.notes.slice(0, 2000) : null,
  );
  revalidatePath("/", "layout");
  return { ok: true };
});
export const OPTIONS = preflight;
