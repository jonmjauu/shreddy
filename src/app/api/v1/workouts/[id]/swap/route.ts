import { revalidatePath } from "next/cache";
import { api, body, preflight } from "@/lib/api/handler";
import { swapExercise } from "@/lib/services/training";

export const POST = api<{ id: string }>(async (request, { id }) => {
  const b = await body<{ fromId?: unknown; toId?: unknown }>(request);
  await swapExercise(id, String(b.fromId ?? ""), String(b.toId ?? ""));
  revalidatePath("/", "layout");
  return { ok: true };
});
export const OPTIONS = preflight;
