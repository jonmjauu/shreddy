import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getStore } from "@/lib/storage";
import {
  SESSION_COOKIE,
  isPasswordProtected,
  isValidSession,
} from "@/lib/session";
import { newId, nowISO } from "@/lib/server-action";

const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Constant-time password check for the token exchange. */
export function passwordMatches(given: string): boolean {
  const expected = process.env.APP_PASSWORD ?? "";
  const a = hash(given);
  const b = hash(expected);
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** Issues a new device token. Returned once; only its hash is stored. */
export async function issueToken(name: string): Promise<string> {
  const token = `shr_${randomBytes(32).toString("hex")}`;
  await getStore().put("deviceTokens", {
    id: newId(),
    name: name.slice(0, 120) || "Device",
    tokenHash: hash(token),
    createdAt: nowISO(),
    lastUsedAt: null,
  });
  return token;
}

/**
 * API requests are allowed with a valid `Authorization: Bearer <device token>`, or the web
 * session cookie. Without APP_PASSWORD the app is open, so the API is too (same as the website).
 */
export async function requireApiAuth(request: Request): Promise<void> {
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.match(/^Bearer\s+(shr_[0-9a-f]{64})$/i)?.[1];
  if (bearer) {
    const store = getStore();
    const row = (
      await store.list("deviceTokens", { tokenHash: hash(bearer) })
    )[0];
    if (!row) throw new ApiError(401, "Invalid or revoked token");
    // Note use at most once a minute to keep writes down.
    if (!row.lastUsedAt || Date.now() - Date.parse(row.lastUsedAt) > 60_000)
      await store.put("deviceTokens", { ...row, lastUsedAt: nowISO() });
    return;
  }
  if (!isPasswordProtected()) return;
  const cookie = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!(await isValidSession(cookie))) throw new ApiError(401, "Not signed in");
}
