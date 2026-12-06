import { api, preflight } from "@/lib/api/handler";
import { isPasswordProtected } from "@/lib/session";

/** Lets the app check a server URL before signing in. */
export const GET = api(
  async () => ({
    app: "shreddy",
    api: 1,
    passwordRequired: isPasswordProtected(),
  }),
  { public: true },
);
export const OPTIONS = preflight;
