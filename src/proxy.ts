import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  isPasswordProtected,
  isValidSession,
} from "@/lib/session";

/** When APP_PASSWORD is set, everything except /login needs a valid session cookie. */
export async function proxy(request: NextRequest) {
  if (
    !isPasswordProtected() ||
    request.nextUrl.pathname.startsWith("/login") ||
    // The app API checks device tokens (or the cookie) itself.
    request.nextUrl.pathname.startsWith("/api/v1/")
  )
    return NextResponse.next();
  if (await isValidSession(request.cookies.get(SESSION_COOKIE)?.value))
    return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
