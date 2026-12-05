import { getStore } from "@/lib/storage";

/** Serves a private progress photo. The proxy requires a session when a password is set. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/photos/[id]">,
) {
  const { id } = await ctx.params;
  const photo = await getStore().get("progressPhotos", id);
  const m = photo?.dataUrl.match(/^data:(image\/[a-z]+);base64,(.*)$/);
  if (!photo || !m) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: {
      "content-type": m[1],
      "cache-control": "private, max-age=86400, immutable",
    },
  });
}
