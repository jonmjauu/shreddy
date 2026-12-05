import "server-only";
import { NextResponse } from "next/server";
import { ApiError, requireApiAuth } from "./auth";

type Ctx<P> = { params: Promise<P> };

/**
 * Wraps an /api/v1 route: checks auth, turns thrown errors into JSON, and sets CORS headers so
 * the Expo app (and Expo web during development) can call it.
 */
export function api<P = Record<string, never>>(
  fn: (request: Request, params: P) => Promise<unknown>,
  opts: { public?: boolean } = {},
) {
  return async (request: Request, ctx: Ctx<P>) => {
    try {
      if (!opts.public) await requireApiAuth(request);
      const data = await fn(request, await ctx.params);
      return NextResponse.json(data ?? { ok: true }, { headers: CORS });
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 400;
      const message = e instanceof Error ? e.message : "Request failed";
      if (!(e instanceof ApiError)) console.error("[api]", e);
      return NextResponse.json({ error: message }, { status, headers: CORS });
    }
  };
}

export const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
};

export const preflight = () =>
  new Response(null, { status: 204, headers: CORS });

export async function body<T = Record<string, unknown>>(
  request: Request,
): Promise<T> {
  const b = (await request.json().catch(() => null)) as T | null;
  if (!b || typeof b !== "object")
    throw new ApiError(400, "Expected a JSON body");
  return b;
}

export function query(request: Request) {
  return new URL(request.url).searchParams;
}
