import "server-only";
import { getStore } from "@/lib/storage";
import type { Goal, Profile } from "@/lib/storage/types";
import { DEFAULT_USER } from "@/lib/storage/sql-store";
import { todayISO } from "@/lib/dates";

export const PROFILE_ID = DEFAULT_USER;

export async function getProfile(): Promise<Profile | null> {
  return getStore().get("profiles", PROFILE_ID);
}

/** The goal in effect on `day`: the latest one that started on or before it. */
export async function getActiveGoal(day = todayISO()): Promise<Goal | null> {
  const goals = await getStore().list("goals");
  return (
    goals
      .filter((g) => g.startsOn <= day)
      .sort((a, b) =>
        a.startsOn + a.createdAt < b.startsOn + b.createdAt ? 1 : -1,
      )[0] ?? null
  );
}
