/**
 * Shapes returned by the Shreddy server's /api/v1 routes. Kept in step with
 * src/lib/storage/types.ts and src/app/api/v1 in the web project.
 */

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export type Macros = { kcal: number; proteinG: number; carbsG: number; fatG: number };

export type Goal = {
  id: string;
  type: 'lose' | 'maintain' | 'gain';
  kcalTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type FoodLog = Macros & {
  id: string;
  foodId: string | null;
  loggedOn: string;
  meal: Meal;
  grams: number;
  foodName: string;
  createdAt: string;
};

export type Food = Macros & {
  id: string;
  source: 'off' | 'usda' | 'custom';
  externalId: string | null;
  name: string;
  brand: string | null;
  barcode: string | null;
  fiberG: number | null;
};

/** Search or barcode hit. Nutrition is per 100 g. */
export type FoodHit = Omit<Food, 'id'> & { servingG: number | null; localId: string | null };

export type HabitLog = {
  loggedOn: string;
  waterMl: number | null;
  sleepH: number | null;
  steps: number | null;
  mood: number | null;
  source: string | null;
};

export type ScorePart = { key: string; label: string; points: number; max: number };

export type Today = {
  day: string;
  profile: { displayName: string | null; unitPref: 'metric' | 'imperial' } | null;
  goal: Goal | null;
  totals: Macros;
  remaining: Macros | null;
  logs: FoodLog[];
  habit: HabitLog | null;
  score: { score: number; parts: ScorePart[] };
  weight: { day: string; kg: number; avg7: number; weekChange: number | null } | null;
  activeWorkout: Workout | null;
  program: {
    name: string;
    week: number;
    totalWeeks: number;
    deloadWeek: boolean;
    finished: boolean;
    nextRoutineId: string | null;
    nextName: string | null;
  } | null;
  expiringSoon: { name: string; expiresOn: string | null }[];
};

export type Exercise = {
  id: string;
  name: string;
  primaryMuscle: string;
  equipment: string | null;
  instructions: string | null;
};

export type Routine = { id: string; name: string };

export type Workout = {
  id: string;
  routineId: string | null;
  exerciseIds: string[] | null;
  startedAt: string;
  endedAt: string | null;
  notes: string | null;
};

export type WorkoutSet = {
  id: string;
  workoutId: string;
  exerciseId: string;
  setNo: number;
  reps: number;
  weightKg: number | null;
  rpe: number | null;
  isWarmup: boolean;
};

export type Suggestion = {
  kind: 'start' | 'increase' | 'repeat' | 'deload' | 'deload-week';
  sets: number;
  reps: number;
  weightKg: number | null;
  reason: string;
};

export type WorkoutView = {
  workout: Workout;
  program: { name: string; week: number; totalWeeks: number; deloadWeek: boolean } | null;
  exercises: {
    exercise: Exercise | null;
    sets: WorkoutSet[];
    lastTime: WorkoutSet[];
    suggestion: Suggestion | null;
    swaps: { equipment: Exercise[]; injury: Exercise[] } | null;
  }[];
};

export type TrainingOverview = {
  activeWorkout: Workout | null;
  routines: Routine[];
  program: {
    id: string;
    name: string;
    week: number;
    totalWeeks: number;
    deloadWeek: boolean;
    finished: boolean;
    nextRoutineId: string | null;
  } | null;
  history: (Workout & { setCount: number; volumeKg: number })[];
};

export type PR = { kind: 'weight' | 'e1rm' | 'reps'; label: string };

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
};

/** Changes made offline, replayed by POST /api/v1/sync (exactly once per id). */
export type OfflineOp =
  | { id: string; kind: 'weight'; day: string; kg: number }
  | { id: string; kind: 'water'; day: string; ml: number }
  | ({ id: string; kind: 'food'; day: string; meal: Meal; name: string; grams: number } & Macros)
  | { id: string; kind: 'set'; at: string; exerciseId: string; reps: number; weightKg: number | null }
  | {
      id: string;
      kind: 'habit';
      day: string;
      sleepH: number | null;
      steps: number | null;
      mood: number | null;
    };

export type DaySummary = { day: string; steps?: number; sleepH?: number; weightKg?: number };

export type DinnerRole = 'main' | 'protein' | 'starch' | 'veg' | 'sauce';

export type DinnerFood = {
  name: string;
  role: DinnerRole;
  /** Per 100 g. */
  per100: Macros;
  portion: number;
  reason: string | null;
  inPantry: boolean;
};

export type DinnerPlan = {
  parts: (DinnerFood & { grams: number; macros: Macros })[];
  totals: Macros;
  target: Macros;
  diff: Macros;
  notes: string[];
};

export type DinnerSuggestion = {
  main: DinnerFood;
  mainGrams: number | null;
  options: DinnerFood[];
  selected: string[];
  plan: DinnerPlan;
  target: Macros;
  personal: boolean;
  source: 'ai' | 'rules';
  note: string | null;
};
