import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { applyOps } from "@/lib/offline/apply";
import { isOfflineOp } from "@/lib/offline/ops";

/** POST { ops: OfflineOp[] } → { done: string[], rejected: string[] }. Safe to retry. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    ops?: unknown;
  } | null;
  if (!body || !Array.isArray(body.ops) || body.ops.length > 500)
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const valid = body.ops.filter(isOfflineOp);
  const rejected = body.ops
    .filter((o) => !isOfflineOp(o))
    .map((o) => String((o as { id?: unknown })?.id ?? ""));
  const done = await applyOps(valid);
  if (done.length) revalidatePath("/", "layout");
  return NextResponse.json({ done, rejected });
}
