/**
 * How the coach remembers every chat:
 * 1. Every message is stored in the database (chat_messages), forever, until the user deletes it.
 * 2. The most recent messages go to the model verbatim.
 * 3. Everything older is folded into a running long-term summary (coach_memory), updated in the
 *    background after replies.
 * 4. For each new question, older messages that share words with it are retrieved and quoted,
 *    so specific details from any past chat can come back even if the summary dropped them.
 */
import type { ChatMessage } from "@/lib/storage/types";

export const RECENT_WINDOW = 20;
/** Summarise once this many messages have left the recent window unsummarised. */
export const SUMMARY_BATCH = 10;

const STOP = new Set(
  "the and for are but not you your yours with this that have has had was were what when where which who why how can could should would will just than then them they their there here about into over under more most some any all very also too only from been being does did doing done its it's i'm im ive i've me my mine our out off get got make made like want need know think much many each other such same own few".split(
    " ",
  ),
);

export function terms(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (w) => w.length >= 3 && !STOP.has(w),
  );
}

/**
 * Older messages most related to `query` (shared rare words score higher), best first.
 * Answers are paired with the question before them so a hit keeps its context.
 */
export function relevantHistory(
  query: string,
  older: ChatMessage[],
  limit = 6,
): ChatMessage[] {
  const q = new Set(terms(query));
  if (q.size === 0 || older.length === 0) return [];
  const docs = older.map((m) => new Set(terms(m.content)));
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d) df.set(t, (df.get(t) ?? 0) + 1);
  const n = docs.length;
  const scored = older
    .map((m, i) => {
      let score = 0;
      for (const t of q)
        if (docs[i].has(t)) score += Math.log(1 + n / (df.get(t) ?? 1));
      return { i, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  const picked = new Set<number>();
  for (const { i } of scored) {
    picked.add(i);
    if (older[i].role === "assistant" && i > 0) picked.add(i - 1);
    else if (older[i].role === "user" && i + 1 < older.length)
      picked.add(i + 1);
  }
  return [...picked].sort((a, b) => a - b).map((i) => older[i]);
}

/** Split history (oldest first) into the part to summarise and the recent verbatim window. */
export function splitHistory(
  all: ChatMessage[],
  summarizedThrough: string | null,
) {
  const recent = all.slice(-RECENT_WINDOW);
  const older = all.slice(0, Math.max(0, all.length - RECENT_WINDOW));
  const unsummarized = older.filter(
    (m) => !summarizedThrough || m.createdAt > summarizedThrough,
  );
  return { recent, older, unsummarized };
}

export const clip = (s: string, n: number) =>
  s.length > n ? `${s.slice(0, n)}…` : s;
