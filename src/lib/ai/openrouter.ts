/**
 * Minimal OpenRouter client for structured (JSON-schema) answers.
 *
 * Privacy: every request sets provider preferences so OpenRouter only routes to providers
 * that do not collect prompts for training (`data_collection: "deny"`) and that keep zero
 * data (`zdr: true`). `require_parameters` makes sure the chosen provider honours the schema.
 */

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

/** Cheap text model with structured-output support (configurable). */
export const DEFAULT_TEXT_MODEL = "openai/gpt-oss-20b";
/** Cheap model with image input (configurable). */
export const DEFAULT_VISION_MODEL = "qwen/qwen3.6-35b-a3b";

export const isAiConfigured = () => Boolean(process.env.OPENROUTER_API_KEY);

export const PRIVACY_PROVIDER_PREFS = {
  data_collection: "deny",
  zdr: true,
  require_parameters: true,
} as const;

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };
export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
};

export class AiError extends Error {}

export function buildRequest(opts: {
  model: string;
  messages: ChatMessage[];
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}) {
  return {
    model: opts.model,
    messages: opts.messages,
    response_format: {
      type: "json_schema",
      json_schema: { name: opts.schemaName, strict: true, schema: opts.schema },
    },
    provider: PRIVACY_PROVIDER_PREFS,
    max_tokens: opts.maxTokens ?? 1200,
    temperature: 0.4,
  };
}

export async function completeJson<T>(
  opts: Parameters<typeof buildRequest>[0] & { timeoutMs?: number },
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new AiError("AI is not set up: add OPENROUTER_API_KEY");

  const res = await fetchImpl(
    process.env.OPENROUTER_BASE_URL || OPENROUTER_URL,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "x-title": "Shreddy",
      },
      body: JSON.stringify(buildRequest(opts)),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 30000),
    },
  );
  const body = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string | null } }[];
    error?: { message?: string };
  } | null;
  if (!res.ok || !body) {
    throw new AiError(
      `OpenRouter error (${res.status}): ${body?.error?.message ?? "no response"}`,
    );
  }
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new AiError("The AI returned an empty answer");
  try {
    // Some models wrap JSON in a code fence despite the schema; strip it.
    return JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, "")) as T;
  } catch {
    throw new AiError("The AI answer wasn't valid JSON");
  }
}

/** Plain-text chat completion (used by the coach). Same privacy routing as completeJson. */
export async function completeText(
  opts: {
    model: string;
    messages: ChatMessage[];
    maxTokens?: number;
    timeoutMs?: number;
  },
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new AiError("AI is not set up: add OPENROUTER_API_KEY");
  const res = await fetchImpl(
    process.env.OPENROUTER_BASE_URL || OPENROUTER_URL,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "x-title": "Shreddy",
      },
      body: JSON.stringify({
        model: opts.model,
        messages: opts.messages,
        provider: { data_collection: "deny", zdr: true },
        max_tokens: opts.maxTokens ?? 1500,
        temperature: 0.5,
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 60000),
    },
  );
  const body = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string | null } }[];
    error?: { message?: string };
  } | null;
  if (!res.ok || !body)
    throw new AiError(
      `OpenRouter error (${res.status}): ${body?.error?.message ?? "no response"}`,
    );
  const content = body.choices?.[0]?.message?.content?.trim();
  if (!content) throw new AiError("The AI returned an empty answer");
  return content;
}
