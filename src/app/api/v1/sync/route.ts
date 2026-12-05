import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/auth";
import { api, body, preflight } from "@/lib/api/handler";
import { applyOps } from "@/lib/offline/apply";
import { isOfflineOp } from "@/lib/offline/ops";

/** The app's offline queue: same ops and exactly-once guarantee as /api/sync. */
export const POST = api(async (request) => {
  const b = await body<{ ops?: unknown }>(request);
  if (!Array.isArray(b.ops) || b.ops.length > 500)
    throw new ApiError(400, "Bad request");
  const valid = b.ops.filter(isOfflineOp);
  const rejected = b.ops
    .filter((o) => !isOfflineOp(o))
    .map((o) => String((o as { id?: unknown })?.id ?? ""));
  const done = await applyOps(valid);
  if (done.length) revalidatePath("/", "layout");
  return { done, rejected };
});
export const OPTIONS = preflight;
