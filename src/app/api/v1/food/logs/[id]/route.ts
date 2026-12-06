import { revalidatePath } from "next/cache";
import { api, preflight } from "@/lib/api/handler";
import { getStore } from "@/lib/storage";

export const DELETE = api<{ id: string }>(async (_request, { id }) => {
  await getStore().remove("foodLogs", id);
  revalidatePath("/", "layout");
  return { ok: true };
});
export const OPTIONS = preflight;
