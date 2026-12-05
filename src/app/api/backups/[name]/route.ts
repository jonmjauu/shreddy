import fs from "node:fs/promises";
import path from "node:path";
import { backupDir, isBackupName } from "@/lib/backup";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/backups/[name]">,
) {
  const { name } = await ctx.params;
  if (!isBackupName(name)) return new Response("Not found", { status: 404 });
  const body = await fs
    .readFile(path.join(backupDir(), name))
    .catch(() => null);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="${name}"`,
    },
  });
}
