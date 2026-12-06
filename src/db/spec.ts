/**
 * Single source of truth for the SQL schema. `schema.pg.ts` and `schema.mysql.ts` build
 * dialect-specific tables from this spec, so Postgres (incl. Supabase) and MySQL/MariaDB
 * always have the same columns. Keys match the record types in src/lib/storage/types.ts.
 *
 * Portable choices: ids and days ("YYYY-MM-DD") and timestamps (ISO 8601) are strings,
 * decimals are doubles, arrays are JSON.
 */
import type { CollectionName, Records } from "@/lib/storage/types";

export type ColumnKind =
  "str" | "text" | "longtext" | "day" | "ts" | "num" | "int" | "bool" | "json";
export type ColumnSpec = {
  kind: ColumnKind;
  required?: boolean;
  length?: number;
};

type TableSpec<C extends CollectionName> = {
  table: string;
  /** Every field except `id` (always the primary key). `user_id` is added to every table. */
  columns: { [K in Exclude<keyof Records[C], "id">]-?: ColumnSpec };
  /** Extra indexes, each prefixed with user_id. */
  indexes?: Exclude<keyof Records[C], "id">[][];
};

const req = (kind: ColumnKind, length?: number): ColumnSpec => ({
  kind,
  required: true,
  length,
});
const opt = (kind: ColumnKind, length?: number): ColumnSpec => ({
  kind,
  length,
});

export const SPEC: { [C in CollectionName]: TableSpec<C> } = {
  profiles: {
    table: "profiles",
    columns: {
      displayName: opt("str", 120),
      sex: opt("str", 16),
      birthDate: opt("day"),
      heightCm: opt("num"),
      activityLevel: opt("str", 16),
      unitPref: req("str", 16),
      createdAt: req("ts"),
    },
  },
  goals: {
    table: "goals",
    columns: {
      type: req("str", 16),
      targetWeightKg: opt("num"),
      rateKgPerWeek: opt("num"),
      kcalTarget: req("int"),
      proteinG: req("int"),
      carbsG: req("int"),
      fatG: req("int"),
      startsOn: req("day"),
      createdAt: req("ts"),
    },
    indexes: [["startsOn"]],
  },
  foods: {
    table: "foods",
    columns: {
      source: req("str", 16),
      externalId: opt("str", 64),
      name: req("str", 255),
      brand: opt("str", 255),
      barcode: opt("str", 32),
      kcal: req("num"),
      proteinG: req("num"),
      carbsG: req("num"),
      fatG: req("num"),
      fiberG: opt("num"),
      createdAt: req("ts"),
    },
    indexes: [["barcode"]],
  },
  foodServings: {
    table: "food_servings",
    columns: {
      foodId: req("str", 36),
      label: req("str", 64),
      grams: req("num"),
    },
    indexes: [["foodId"]],
  },
  foodLogs: {
    table: "food_logs",
    columns: {
      foodId: opt("str", 36),
      loggedOn: req("day"),
      meal: req("str", 16),
      grams: req("num"),
      foodName: req("str", 255),
      kcal: req("num"),
      proteinG: req("num"),
      carbsG: req("num"),
      fatG: req("num"),
      createdAt: req("ts"),
    },
    indexes: [["loggedOn"]],
  },
  exercises: {
    table: "exercises",
    columns: {
      name: req("str", 120),
      primaryMuscle: req("str", 32),
      secondaryMuscles: req("json"),
      equipment: opt("str", 64),
      instructions: opt("text"),
      createdAt: req("ts"),
    },
  },
  routines: {
    table: "routines",
    columns: { name: req("str", 120), createdAt: req("ts") },
  },
  routineExercises: {
    table: "routine_exercises",
    columns: {
      routineId: req("str", 36),
      exerciseId: req("str", 36),
      position: req("int"),
      targetSets: opt("int"),
      targetReps: opt("int"),
    },
    indexes: [["routineId"]],
  },
  workouts: {
    table: "workouts",
    columns: {
      routineId: opt("str", 36),
      exerciseIds: opt("json"),
      startedAt: req("ts"),
      endedAt: opt("ts"),
      notes: opt("text"),
    },
    indexes: [["startedAt"]],
  },
  workoutSets: {
    table: "workout_sets",
    columns: {
      workoutId: req("str", 36),
      exerciseId: req("str", 36),
      setNo: req("int"),
      reps: req("int"),
      weightKg: opt("num"),
      rpe: opt("num"),
      isWarmup: req("bool"),
    },
    indexes: [["workoutId"], ["exerciseId"]],
  },
  bodyMetrics: {
    table: "body_metrics",
    columns: {
      measuredOn: req("day"),
      weightKg: opt("num"),
      bodyFatPct: opt("num"),
      waistCm: opt("num"),
    },
    indexes: [["measuredOn"]],
  },
  habitLogs: {
    table: "habit_logs",
    columns: {
      loggedOn: req("day"),
      waterMl: opt("int"),
      sleepH: opt("num"),
      steps: opt("int"),
      mood: opt("int"),
      source: opt("str", 32),
    },
    indexes: [["loggedOn"]],
  },
  pantryItems: {
    table: "pantry_items",
    columns: {
      name: req("str", 255),
      grams: opt("num"),
      foodId: opt("str", 36),
      expiresOn: opt("day"),
      addedAt: req("ts"),
    },
    indexes: [["expiresOn"]],
  },
  programEnrollments: {
    table: "program_enrollments",
    columns: {
      programId: req("str", 64),
      routineIds: req("json"),
      nextDay: req("int"),
      completedSessions: req("int"),
      active: req("bool"),
      startedOn: req("day"),
      createdAt: req("ts"),
    },
  },
  recipes: {
    table: "recipes",
    columns: {
      name: req("str", 255),
      servings: req("num"),
      steps: opt("text"),
      createdAt: req("ts"),
    },
  },
  recipeItems: {
    table: "recipe_items",
    columns: {
      recipeId: req("str", 36),
      foodId: opt("str", 36),
      name: req("str", 255),
      grams: req("num"),
      kcal: req("num"),
      proteinG: req("num"),
      carbsG: req("num"),
      fatG: req("num"),
      position: req("int"),
    },
    indexes: [["recipeId"]],
  },
  mealPlanEntries: {
    table: "meal_plan_entries",
    columns: {
      planDay: req("day"),
      meal: req("str", 16),
      title: req("str", 255),
      recipeId: opt("str", 36),
      ingredients: req("json"),
      kcal: req("num"),
      proteinG: req("num"),
      carbsG: req("num"),
      fatG: req("num"),
      createdAt: req("ts"),
    },
    indexes: [["planDay"]],
  },
  shoppingItems: {
    table: "shopping_items",
    columns: {
      name: req("str", 255),
      grams: opt("num"),
      checked: req("bool"),
      source: req("str", 16),
      createdAt: req("ts"),
    },
  },
  checkIns: {
    table: "check_ins",
    columns: {
      weekStart: req("day"),
      avgWeightKg: opt("num"),
      prevAvgWeightKg: opt("num"),
      avgKcal: opt("num"),
      loggedDays: req("int"),
      oldKcalTarget: opt("int"),
      newKcalTarget: opt("int"),
      applied: req("bool"),
      note: opt("text"),
      createdAt: req("ts"),
    },
    indexes: [["weekStart"]],
  },
  chatMessages: {
    table: "chat_messages",
    columns: {
      role: req("str", 16),
      content: req("longtext"),
      createdAt: req("ts"),
    },
    indexes: [["createdAt"]],
  },
  coachMemory: {
    table: "coach_memory",
    columns: {
      summary: req("longtext"),
      summarizedThrough: opt("ts"),
      updatedAt: req("ts"),
    },
  },
  progressPhotos: {
    table: "progress_photos",
    columns: {
      takenOn: req("day"),
      pose: opt("str", 32),
      dataUrl: req("longtext"),
      weightKg: opt("num"),
      waistCm: opt("num"),
      note: opt("text"),
      createdAt: req("ts"),
    },
    indexes: [["takenOn"]],
  },
  syncOps: {
    table: "sync_ops",
    columns: { kind: req("str", 16), appliedAt: req("ts") },
  },
  deviceTokens: {
    table: "device_tokens",
    columns: {
      name: req("str", 120),
      tokenHash: req("str", 64),
      createdAt: req("ts"),
      lastUsedAt: opt("ts"),
    },
    indexes: [["tokenHash"]],
  },
};

export const snake = (key: string) =>
  key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
