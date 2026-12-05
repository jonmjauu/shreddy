"use server";

import { revalidatePath } from "next/cache";
import { createBackup } from "@/lib/backup";
import { requireSession } from "@/lib/server-action";

export async function backupNow() {
  await requireSession();
  await createBackup();
  revalidatePath("/settings");
}
