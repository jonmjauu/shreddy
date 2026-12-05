import "server-only";
import { getStore } from "@/lib/storage";
import type { PantryItem } from "@/lib/storage/types";
import { addDays } from "@/lib/dates";

export async function getPantry(): Promise<PantryItem[]> {
  const items = await getStore().list("pantryItems");
  // Expiring soonest first, then newest.
  return items.sort((a, b) => {
    const ea = a.expiresOn ?? "9999-12-31";
    const eb = b.expiresOn ?? "9999-12-31";
    return ea !== eb ? (ea < eb ? -1 : 1) : a.addedAt < b.addedAt ? 1 : -1;
  });
}

export type ExpiryStatus = "expired" | "today" | "soon" | "ok" | "none";

export function expiryStatus(
  expiresOn: string | null,
  today: string,
): ExpiryStatus {
  if (!expiresOn) return "none";
  if (expiresOn < today) return "expired";
  if (expiresOn === today) return "today";
  if (expiresOn <= addDays(today, 2)) return "soon";
  return "ok";
}

export async function getExpiringSoon(today: string): Promise<PantryItem[]> {
  return (await getPantry()).filter((i) =>
    ["expired", "today", "soon"].includes(expiryStatus(i.expiresOn, today)),
  );
}
