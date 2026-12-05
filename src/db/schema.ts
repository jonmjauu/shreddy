/**
 * Shreddy database schema (Phase 1 tables).
 * All quantities are stored metric: kg, cm, grams, kcal, ml. Convert for display only.
 * `user_id` columns reference Supabase's auth.users(id); row-level security policies
 * live in drizzle/0001_rls.sql.
 */
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const userId = () => uuid("user_id").notNull();
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const grams = (name: string) =>
  numeric(name, { precision: 8, scale: 2, mode: "number" });

export const sexEnum = pgEnum("sex", ["male", "female"]);
export const activityLevelEnum = pgEnum("activity_level", [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
]);
export const goalTypeEnum = pgEnum("goal_type", ["lose", "maintain", "gain"]);
export const unitPrefEnum = pgEnum("unit_pref", ["metric", "imperial"]);
export const foodSourceEnum = pgEnum("food_source", ["off", "usda", "custom"]);
export const mealEnum = pgEnum("meal", [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
]);

// ---------- Profile and goals ----------

export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey(),
  displayName: text("display_name"),
  sex: sexEnum("sex"),
  birthDate: date("birth_date"),
  heightCm: numeric("height_cm", { precision: 5, scale: 1, mode: "number" }),
  activityLevel: activityLevelEnum("activity_level").default("moderate"),
  unitPref: unitPrefEnum("unit_pref").notNull().default("metric"),
  createdAt: createdAt(),
});

export const goals = pgTable(
  "goals",
  {
    id: id(),
    userId: userId(),
    type: goalTypeEnum("type").notNull(),
    targetWeightKg: numeric("target_weight_kg", {
      precision: 5,
      scale: 1,
      mode: "number",
    }),
    rateKgPerWeek: numeric("rate_kg_per_week", {
      precision: 3,
      scale: 2,
      mode: "number",
    }),
    kcalTarget: integer("kcal_target").notNull(),
    proteinG: integer("protein_g").notNull(),
    carbsG: integer("carbs_g").notNull(),
    fatG: integer("fat_g").notNull(),
    startsOn: date("starts_on").notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [index("goals_user_starts_idx").on(t.userId, t.startsOn)],
);

// ---------- Nutrition ----------

/** Shared cache of foods from Open Food Facts / USDA, plus user-created custom foods. Values per 100 g. */
export const foods = pgTable(
  "foods",
  {
    id: id(),
    source: foodSourceEnum("source").notNull(),
    externalId: text("external_id"),
    name: text("name").notNull(),
    brand: text("brand"),
    barcode: text("barcode"),
    kcal: grams("kcal").notNull(),
    proteinG: grams("protein_g").notNull(),
    carbsG: grams("carbs_g").notNull(),
    fatG: grams("fat_g").notNull(),
    fiberG: grams("fiber_g"),
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("foods_source_external_idx").on(t.source, t.externalId),
    index("foods_barcode_idx").on(t.barcode),
  ],
);

export const foodServings = pgTable("food_servings", {
  id: id(),
  foodId: uuid("food_id")
    .notNull()
    .references(() => foods.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  grams: grams("grams").notNull(),
});

/** A logged portion. Nutrition is snapshotted so later edits to a food don't rewrite history. */
export const foodLogs = pgTable(
  "food_logs",
  {
    id: id(),
    userId: userId(),
    foodId: uuid("food_id").references(() => foods.id, {
      onDelete: "set null",
    }),
    loggedOn: date("logged_on").notNull(),
    meal: mealEnum("meal").notNull(),
    grams: grams("grams").notNull(),
    foodName: text("food_name").notNull(),
    kcal: grams("kcal").notNull(),
    proteinG: grams("protein_g").notNull(),
    carbsG: grams("carbs_g").notNull(),
    fatG: grams("fat_g").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("food_logs_user_day_idx").on(t.userId, t.loggedOn)],
);

// ---------- Training ----------

export const exercises = pgTable("exercises", {
  id: id(),
  name: text("name").notNull(),
  primaryMuscle: text("primary_muscle").notNull(),
  secondaryMuscles: text("secondary_muscles").array().notNull().default([]),
  equipment: text("equipment"),
  instructions: text("instructions"),
  isCustom: boolean("is_custom").notNull().default(false),
  createdBy: uuid("created_by"),
  createdAt: createdAt(),
});

export const routines = pgTable("routines", {
  id: id(),
  userId: userId(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const routineExercises = pgTable("routine_exercises", {
  id: id(),
  routineId: uuid("routine_id")
    .notNull()
    .references(() => routines.id, { onDelete: "cascade" }),
  exerciseId: uuid("exercise_id")
    .notNull()
    .references(() => exercises.id),
  position: smallint("position").notNull(),
  targetSets: smallint("target_sets"),
  targetReps: smallint("target_reps"),
});

export const workouts = pgTable(
  "workouts",
  {
    id: id(),
    userId: userId(),
    routineId: uuid("routine_id").references(() => routines.id, {
      onDelete: "set null",
    }),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    notes: text("notes"),
  },
  (t) => [index("workouts_user_started_idx").on(t.userId, t.startedAt)],
);

export const workoutSets = pgTable(
  "workout_sets",
  {
    id: id(),
    workoutId: uuid("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercises.id),
    setNo: smallint("set_no").notNull(),
    reps: smallint("reps").notNull(),
    weightKg: numeric("weight_kg", { precision: 6, scale: 2, mode: "number" }),
    rpe: numeric("rpe", { precision: 3, scale: 1, mode: "number" }),
    isWarmup: boolean("is_warmup").notNull().default(false),
  },
  (t) => [index("workout_sets_workout_idx").on(t.workoutId)],
);

// ---------- Body and habits ----------

export const bodyMetrics = pgTable(
  "body_metrics",
  {
    id: id(),
    userId: userId(),
    measuredOn: date("measured_on").notNull(),
    weightKg: numeric("weight_kg", { precision: 5, scale: 2, mode: "number" }),
    bodyFatPct: numeric("body_fat_pct", {
      precision: 4,
      scale: 1,
      mode: "number",
    }),
    waistCm: numeric("waist_cm", { precision: 5, scale: 1, mode: "number" }),
  },
  (t) => [uniqueIndex("body_metrics_user_day_idx").on(t.userId, t.measuredOn)],
);

export const habitLogs = pgTable(
  "habit_logs",
  {
    id: id(),
    userId: userId(),
    loggedOn: date("logged_on").notNull(),
    waterMl: integer("water_ml"),
    sleepH: numeric("sleep_h", { precision: 3, scale: 1, mode: "number" }),
    steps: integer("steps"),
  },
  (t) => [uniqueIndex("habit_logs_user_day_idx").on(t.userId, t.loggedOn)],
);
