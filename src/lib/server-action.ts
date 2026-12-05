import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, isValidSession } from "@/lib/session";

/** Server Actions are public endpoints: check the session in each one, not only in the proxy. */
export async function requireSession() {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isValidSession(cookie))) throw new Error("Not signed in");
}

export const newId = () => crypto.randomUUID();
export const nowISO = () => new Date().toISOString();

/** Parses a number from a form field; empty means null. Throws on garbage. */
export function num(
  formData: FormData,
  key: string,
  opts: { min?: number; max?: number } = {},
): number | null {
  const raw = String(formData.get(key) ?? "")
    .trim()
    .replace(",", ".");
  if (raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`${key} must be a number`);
  if (opts.min !== undefined && n < opts.min)
    throw new Error(`${key} must be at least ${opts.min}`);
  if (opts.max !== undefined && n > opts.max)
    throw new Error(`${key} must be at most ${opts.max}`);
  return n;
}

export function str(formData: FormData, key: string): string | null {
  const v = String(formData.get(key) ?? "").trim();
  return v === "" ? null : v;
}

export function oneOf<T extends string>(
  formData: FormData,
  key: string,
  allowed: readonly T[],
): T | null {
  const v = str(formData, key);
  if (v === null) return null;
  if (!(allowed as readonly string[]).includes(v))
    throw new Error(`Invalid ${key}`);
  return v as T;
}
