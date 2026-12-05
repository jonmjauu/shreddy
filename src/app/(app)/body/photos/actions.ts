"use server";

import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/storage";
import { isDay, todayISO } from "@/lib/dates";
import { newId, nowISO, requireSession } from "@/lib/server-action";

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_CHARS = 3_500_000;

export async function addProgressPhoto(input: {
  dataUrl: string;
  pose: string | null;
  takenOn: string | null;
  note: string | null;
}): Promise<{ error?: string }> {
  await requireSession();
  if (
    typeof input.dataUrl !== "string" ||
    input.dataUrl.length > MAX_CHARS ||
    !DATA_URL.test(input.dataUrl)
  )
    return { error: "That image couldn't be read. Try a JPEG or PNG." };
  const takenOn =
    typeof input.takenOn === "string" && isDay(input.takenOn)
      ? input.takenOn
      : todayISO();
  const store = getStore();
  // Pair the photo with that day's measurements, if any.
  const metric = (await store.list("bodyMetrics", { measuredOn: takenOn }))[0];
  await store.put("progressPhotos", {
    id: newId(),
    takenOn,
    pose: ["front", "side", "back"].includes(String(input.pose))
      ? String(input.pose)
      : null,
    dataUrl: input.dataUrl,
    weightKg: metric?.weightKg ?? null,
    waistCm: metric?.waistCm ?? null,
    note:
      typeof input.note === "string" && input.note.trim()
        ? input.note.trim().slice(0, 500)
        : null,
    createdAt: nowISO(),
  });
  revalidatePath("/body/photos");
  return {};
}

export async function deleteProgressPhoto(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  if (id) await getStore().remove("progressPhotos", id);
  revalidatePath("/body/photos");
}
