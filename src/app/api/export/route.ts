import { getStore } from "@/lib/storage";
import { exportAll } from "@/lib/storage/transfer";

export async function GET() {
  const file = await exportAll(getStore());
  const day = file.exportedAt.slice(0, 10);
  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="shreddy-export-${day}.json"`,
    },
  });
}
