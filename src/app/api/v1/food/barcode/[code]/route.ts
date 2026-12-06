import { ApiError } from "@/lib/api/auth";
import { api, preflight } from "@/lib/api/handler";
import { findByBarcode } from "@/lib/services/food";

export const GET = api<{ code: string }>(async (_request, { code }) => {
  if (!/^\d{6,14}$/.test(code)) throw new ApiError(400, "Not a barcode");
  return { hit: await findByBarcode(code) };
});
export const OPTIONS = preflight;
