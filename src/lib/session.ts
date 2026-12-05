/** Optional single password gate, enabled by setting APP_PASSWORD. Works in the proxy and on the server. */
export const SESSION_COOKIE = "shreddy_session";

export const isPasswordProtected = () => Boolean(process.env.APP_PASSWORD);

/** Cookie value: HMAC-SHA256 of a fixed label keyed by the password. Changing the password signs everyone out. */
export async function sessionToken(
  password = process.env.APP_PASSWORD ?? "",
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode("shreddy-session-v1"),
  );
  return Array.from(new Uint8Array(sig), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function isValidSession(
  cookieValue: string | undefined,
): Promise<boolean> {
  if (!isPasswordProtected()) return true;
  if (!cookieValue) return false;
  const expected = await sessionToken();
  if (cookieValue.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++)
    diff |= cookieValue.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
