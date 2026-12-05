import { NextResponse, type NextRequest } from "next/server";
import { getPantry } from "@/lib/data/pantry";
import { getRemaining } from "@/lib/data/remaining";
import { todayISO } from "@/lib/dates";
import { getIdeas } from "@/lib/pantry/ideas";

/** POST { focus?: string, mode?: "pantry" | "gap" } → meal ideas from the pantry and today's remaining targets. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    focus?: unknown;
    mode?: unknown;
  };
  const today = todayISO();
  const [pantry, { remaining, goalType }] = await Promise.all([
    getPantry(),
    getRemaining(today),
  ]);
  const ideas = await getIdeas({
    pantry: pantry.map((p) => ({
      name: p.name,
      grams: p.grams,
      expiresOn: p.expiresOn,
    })),
    focus: typeof body.focus === "string" ? body.focus.slice(0, 120) : null,
    remaining,
    goal: goalType,
    today,
    mode: body.mode === "gap" ? "gap" : "pantry",
  });
  return NextResponse.json(ideas);
}
