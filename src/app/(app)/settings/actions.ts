"use server";

import { revalidatePath } from "next/cache";
import { createBackup } from "@/lib/backup";
import { requireSession, str } from "@/lib/server-action";
import { getStore } from "@/lib/storage";

export async function backupNow() {
  await requireSession();
  await createBackup();
  revalidatePath("/settings");
}

export async function revokeDeviceToken(formData: FormData) {
  await requireSession();
  const id = str(formData, "id");
  if (id) await getStore().remove("deviceTokens", id);
  revalidatePath("/settings");
}
