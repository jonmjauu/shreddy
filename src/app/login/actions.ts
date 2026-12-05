"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, isValidSession, sessionToken } from "@/lib/session";

export async function signIn(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const token = await sessionToken(password);
  if (!(await isValidSession(token))) redirect("/login?error=1");

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  redirect("/");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
