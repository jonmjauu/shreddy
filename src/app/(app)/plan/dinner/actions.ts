"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/server-action";
import {
  DinnerError,
  logDinner,
  suggestDinner,
  type DinnerSuggestion,
} from "@/lib/services/dinner";

export type SuggestResult = { data?: DinnerSuggestion; error?: string };

export async function suggestDinnerAction(
  text: string,
  reserveKcal: number,
  day: string,
): Promise<SuggestResult> {
  await requireSession();
  try {
    return {
      data: await suggestDinner({ text, reserveKcal, day: valid(day) }),
    };
  } catch (e) {
    return {
      error: e instanceof DinnerError ? e.message : "Couldn't plan that dinner",
    };
  }
}

export async function logDinnerAction(
  parts: { food: unknown; grams: number }[],
  day: string,
): Promise<{ error?: string; logged?: number }> {
  await requireSession();
  try {
    const logs = await logDinner({ parts, day: valid(day) });
    revalidatePath("/", "layout");
    return { logged: logs.length };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't log it" };
  }
}

const valid = (day: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined;
