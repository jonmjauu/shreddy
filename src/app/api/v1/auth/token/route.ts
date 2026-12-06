import { ApiError, issueToken, passwordMatches } from "@/lib/api/auth";
import { api, body, preflight } from "@/lib/api/handler";
import { isPasswordProtected } from "@/lib/session";

/** POST { password, deviceName } → { token }. The token is shown once; revoke it in Settings. */
export const POST = api(
  async (request) => {
    const b = await body<{ password?: unknown; deviceName?: unknown }>(request);
    if (isPasswordProtected() && !passwordMatches(String(b.password ?? ""))) {
      await new Promise((r) => setTimeout(r, 750)); // slow down guessing
      throw new ApiError(401, "Wrong password");
    }
    return { token: await issueToken(String(b.deviceName ?? "iPhone")) };
  },
  { public: true },
);
export const OPTIONS = preflight;
