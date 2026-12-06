import type { Session } from './session';
import type {
  ChatMessage,
  DaySummary,
  DinnerFood,
  DinnerPlan,
  DinnerSuggestion,
  FoodHit,
  FoodLog,
  Food,
  Meal,
  OfflineOp,
  PR,
  Today,
  TrainingOverview,
  Workout,
  WorkoutSet,
  WorkoutView,
} from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
  /** True when the server couldn't be reached at all (no signal, server down). */
  get offline() {
    return this.status === 0;
  }
}

const TIMEOUT_MS = 15000;

async function request<T>(
  serverUrl: string,
  token: string | null,
  path: string,
  init: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${serverUrl}/api/v1${path}`, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: {
        accept: 'application/json',
        ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "Can't reach your Shreddy server");
  } finally {
    clearTimeout(timer);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Server error ${res.status}`);
  if (data === null) throw new ApiError(res.status, 'Not a Shreddy server');
  return data;
}

/** Before signing in: is this a Shreddy server, and does it need a password? */
export async function ping(serverUrl: string) {
  const r = await request<{ app?: string; api?: number; passwordRequired?: boolean }>(
    serverUrl,
    null,
    '/ping',
  );
  if (r.app !== 'shreddy') throw new ApiError(400, 'Not a Shreddy server');
  return { passwordRequired: r.passwordRequired === true };
}

export async function signIn(serverUrl: string, password: string, deviceName: string) {
  const r = await request<{ token: string }>(serverUrl, null, '/auth/token', {
    body: { password, deviceName },
  });
  return r.token;
}

/** Every call the app makes once signed in. */
export function createClient(s: Session) {
  const call = <T>(path: string, init?: Parameters<typeof request>[3]) =>
    request<T>(s.serverUrl, s.token, path, init);
  return {
    today: (day?: string) => call<Today>(`/today${day ? `?day=${day}` : ''}`),

    searchFoods: (q: string) =>
      call<{ hits: FoodHit[]; errors: string[] }>(`/food/search?q=${encodeURIComponent(q)}`),
    barcode: (code: string) => call<{ hit: FoodHit | null }>(`/food/barcode/${code}`),
    recentFoods: () => call<{ recent: { food: Food; lastGrams: number }[] }>('/food/recent'),
    foodLogs: (day: string) => call<{ day: string; logs: FoodLog[] }>(`/food/logs?day=${day}`),
    logFood: (input: {
      foodId?: string;
      food?: FoodHit;
      grams: number;
      meal: Meal;
      day: string;
    }) => call<{ log: FoodLog }>('/food/logs', { body: input }),
    deleteFoodLog: (id: string) => call<{ ok: true }>(`/food/logs/${id}`, { method: 'DELETE' }),

    training: () => call<TrainingOverview>('/training'),
    startWorkout: (routineId: string | null) =>
      call<{ workout: Workout }>('/workouts', { body: { routineId } }),
    workout: (id: string) => call<WorkoutView>(`/workouts/${id}`),
    logSet: (
      workoutId: string,
      input: { exerciseId: string; reps: number; weightKg: number | null; rpe?: number | null },
    ) =>
      call<{ set: WorkoutSet; prs: PR[]; restSeconds: number }>(`/workouts/${workoutId}/sets`, {
        body: input,
      }),
    swap: (workoutId: string, fromId: string, toId: string) =>
      call<{ ok: true }>(`/workouts/${workoutId}/swap`, { body: { fromId, toId } }),
    finishWorkout: (workoutId: string, notes: string | null) =>
      call<{ ok: true }>(`/workouts/${workoutId}/finish`, { body: { notes } }),

    coachHistory: (before?: string) =>
      call<{ messages: ChatMessage[]; hasMore: boolean; total: number }>(
        `/coach/messages?limit=50${before ? `&before=${encodeURIComponent(before)}` : ''}`,
      ),
    askCoach: (text: string) =>
      call<{ user: ChatMessage; reply: ChatMessage }>('/coach/messages', {
        body: { text },
        timeoutMs: 90000,
      }),

    suggestDinner: (text: string, reserveKcal: number, day: string) =>
      call<DinnerSuggestion>('/dinner/suggest', {
        body: { text, reserveKcal, day },
        timeoutMs: 60000,
      }),
    planDinner: (input: {
      main: DinnerFood;
      mainGrams: number | null;
      sides: DinnerFood[];
      reserveKcal: number;
      day: string;
    }) => call<DinnerPlan & { personal: boolean }>('/dinner/plan', { body: input }),
    logDinner: (parts: { food: DinnerFood; grams: number }[], day: string) =>
      call<{ logs: FoodLog[] }>('/dinner/log', { body: { parts, day } }),

    sync: (ops: OfflineOp[]) =>
      call<{ done: string[]; rejected: string[] }>('/sync', { body: { ops } }),
    importHealth: (days: DaySummary[]) =>
      call<{ days: number; weights: number }>('/health/import', {
        body: { source: 'apple-health', days },
      }),
  };
}

export type Client = ReturnType<typeof createClient>;
