import { NextResponse, type NextRequest } from "next/server";
import { isAiConfigured } from "@/lib/ai/openrouter";
import { estimateFromPhoto } from "@/lib/ai/photo";

const MAX_BYTES = 2_500_000; // the client downsizes to ~768 px JPEG, well under this

/** POST { image: dataURL, hint?: string } → estimated foods with grams and macros. */
export async function POST(request: NextRequest) {
  if (!isAiConfigured()) {
    return NextResponse.json(
      { error: "Photo estimates need an OpenRouter key (OPENROUTER_API_KEY)." },
      { status: 503 },
    );
  }
  const raw = await request.text();
  if (raw.length > MAX_BYTES)
    return NextResponse.json({ error: "Image too large" }, { status: 413 });
  try {
    const { image, hint } = JSON.parse(raw) as {
      image?: string;
      hint?: string;
    };
    if (!image)
      return NextResponse.json({ error: "Missing image" }, { status: 400 });
    return NextResponse.json(
      await estimateFromPhoto(image, hint?.slice(0, 300) || null),
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Estimate failed" },
      { status: 502 },
    );
  }
}
