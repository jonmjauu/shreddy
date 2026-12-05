import { completeJson, DEFAULT_VISION_MODEL } from "./openrouter";

export type PhotoItem = {
  name: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};
export type PhotoEstimate = { items: PhotoItem[]; notes: string };

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["items", "notes"],
  properties: {
    items: {
      type: "array",
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "grams", "kcal", "proteinG", "carbsG", "fatG"],
        properties: {
          name: { type: "string" },
          grams: { type: "number" },
          kcal: { type: "number" },
          proteinG: { type: "number" },
          carbsG: { type: "number" },
          fatG: { type: "number" },
        },
      },
    },
    notes: { type: "string" },
  },
};

/** Estimates the foods, portions and macros in a meal photo (data URL). Totals per item, not per 100 g. */
export async function estimateFromPhoto(
  dataUrl: string,
  hint: string | null,
): Promise<PhotoEstimate> {
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl))
    throw new Error("Unsupported image");
  const out = await completeJson<PhotoEstimate>({
    model: process.env.OPENROUTER_VISION_MODEL || DEFAULT_VISION_MODEL,
    schemaName: "meal_photo_estimate",
    schema: SCHEMA,
    timeoutMs: 45000,
    messages: [
      {
        role: "system",
        content:
          "You estimate food from meal photos for a calorie tracker. List each distinct food with an estimated cooked weight in grams and the calories and macros for that amount. Use plate size, cutlery and packaging as scale cues. Prefer slightly higher estimates for oils and sauces. In notes, say in one sentence what was hard to judge.",
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: hint
              ? `Extra info from the user: ${hint}`
              : "Estimate this meal.",
          },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
  });
  const clean = (n: number) => Math.max(0, Math.round(Number(n) || 0));
  return {
    notes: out.notes ?? "",
    items: (out.items ?? []).map((i) => ({
      name: String(i.name).slice(0, 120),
      grams: clean(i.grams),
      kcal: clean(i.kcal),
      proteinG: clean(i.proteinG),
      carbsG: clean(i.carbsG),
      fatG: clean(i.fatG),
    })),
  };
}
