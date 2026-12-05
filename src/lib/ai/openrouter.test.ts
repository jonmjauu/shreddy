import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AiError,
  buildRequest,
  completeJson,
  OPENROUTER_URL,
} from "./openrouter";

const schema = {
  type: "object",
  properties: { a: { type: "number" } },
  required: ["a"],
  additionalProperties: false,
};

describe("buildRequest", () => {
  it("always restricts routing to no-training, zero-retention providers", () => {
    const req = buildRequest({
      model: "m",
      messages: [{ role: "user", content: "hi" }],
      schemaName: "x",
      schema,
    });
    expect(req.provider).toEqual({
      data_collection: "deny",
      zdr: true,
      require_parameters: true,
    });
    expect(req.response_format).toEqual({
      type: "json_schema",
      json_schema: { name: "x", strict: true, schema },
    });
  });
});

describe("completeJson", () => {
  beforeEach(() => vi.stubEnv("OPENROUTER_API_KEY", "test-key"));
  afterEach(() => vi.unstubAllEnvs());

  const reply = (content: string, status = 200) =>
    vi.fn(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
          status,
        }),
    );

  it("posts to OpenRouter with the key and parses the JSON answer", async () => {
    const f = reply('{"a": 1}');
    await expect(
      completeJson(
        { model: "m", messages: [], schemaName: "x", schema },
        f as unknown as typeof fetch,
      ),
    ).resolves.toEqual({ a: 1 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(OPENROUTER_URL);
    expect((init.headers as Record<string, string>).authorization).toBe(
      "Bearer test-key",
    );
    expect(JSON.parse(String(init.body)).provider.zdr).toBe(true);
  });

  it("strips code fences", async () => {
    const f = reply('```json\n{"a": 2}\n```');
    await expect(
      completeJson(
        { model: "m", messages: [], schemaName: "x", schema },
        f as unknown as typeof fetch,
      ),
    ).resolves.toEqual({ a: 2 });
  });

  it("reports API errors", async () => {
    const f = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ error: { message: "No endpoints found" } }),
          { status: 404 },
        ),
    );
    await expect(
      completeJson(
        { model: "m", messages: [], schemaName: "x", schema },
        f as unknown as typeof fetch,
      ),
    ).rejects.toThrow("No endpoints found");
  });

  it("refuses without a key", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    await expect(
      completeJson({ model: "m", messages: [], schemaName: "x", schema }),
    ).rejects.toBeInstanceOf(AiError);
  });
});
