import { after } from "next/server";
import { ApiError } from "@/lib/api/auth";
import { api, body, preflight, query } from "@/lib/api/handler";
import { askCoach, getChatHistory, updateCoachMemory } from "@/lib/coach/coach";

/** GET ?limit=50&before=<ISO> → older pages of the full chat history (oldest first). */
export const GET = api(async (request) => {
  const q = query(request);
  const limit = Math.min(200, Math.max(1, Number(q.get("limit")) || 50));
  const before = q.get("before");
  const all = await getChatHistory();
  const upto = before ? all.filter((m) => m.createdAt < before) : all;
  return {
    messages: upto.slice(-limit),
    hasMore: upto.length > limit,
    total: all.length,
  };
});

/** POST { text } → { user, reply }. Same memory as the web coach. */
export const POST = api(async (request) => {
  const b = await body<{ text?: unknown }>(request);
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 4000) : "";
  if (!text) throw new ApiError(400, "Type a question first");
  const out = await askCoach(text);
  after(() => updateCoachMemory().catch(() => false));
  return out;
});
export const OPTIONS = preflight;
