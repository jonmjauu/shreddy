"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { askCoach, updateCoachMemory } from "@/lib/coach/coach";
import { requireSession } from "@/lib/server-action";
import type { ChatMessage } from "@/lib/storage/types";

export async function sendCoachMessage(
  text: string,
): Promise<{ user: ChatMessage; reply: ChatMessage } | { error: string }> {
  await requireSession();
  const clean = typeof text === "string" ? text.trim().slice(0, 4000) : "";
  if (!clean) return { error: "Type a question first." };
  const out = await askCoach(clean);
  // Fold older chats into long-term memory once the reply is on its way.
  after(() => updateCoachMemory().catch(() => false));
  revalidatePath("/coach");
  return out;
}

export async function refreshCoachMemory() {
  await requireSession();
  await updateCoachMemory(true);
  revalidatePath("/coach");
}
