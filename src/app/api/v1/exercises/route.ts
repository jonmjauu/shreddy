import { api, preflight } from "@/lib/api/handler";
import { getExercises } from "@/lib/data/training";

export const GET = api(async () => ({ exercises: await getExercises() }));
export const OPTIONS = preflight;
