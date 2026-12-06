/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  primaryKey,
  index,
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import type { CollectionName } from "@/lib/storage/types";
import { SPEC, snake, type ColumnSpec } from "./spec";

function column(key: string, c: ColumnSpec) {
  const name = snake(key);
  const col: any = {
    str: () => text(name),
    text: () => text(name),
    longtext: () => text(name),
    day: () => text(name),
    ts: () => text(name),
    num: () => real(name),
    int: () => integer(name),
    bool: () => integer(name, { mode: "boolean" }),
    json: () => text(name, { mode: "json" }),
  }[c.kind]();
  return c.required ? col.notNull() : col;
}

function build(collection: CollectionName) {
  const spec = SPEC[collection];
  const cols: Record<string, any> = {
    id: text("id").notNull(),
    userId: text("user_id").notNull(),
  };
  for (const [key, c] of Object.entries(spec.columns) as [string, ColumnSpec][])
    cols[key] = column(key, c);
  return sqliteTable(spec.table, cols, (t: any) => [
    primaryKey({ columns: [t.userId, t.id] }),
    ...(spec.indexes ?? []).map((keys) =>
      index(
        `${spec.table}_${keys.map((k) => snake(String(k))).join("_")}_idx`,
      ).on(t.userId, ...keys.map((k) => t[k as string])),
    ),
  ]);
}

export const profiles = build("profiles");
export const goals = build("goals");
export const foods = build("foods");
export const foodServings = build("foodServings");
export const foodLogs = build("foodLogs");
export const exercises = build("exercises");
export const routines = build("routines");
export const routineExercises = build("routineExercises");
export const workouts = build("workouts");
export const workoutSets = build("workoutSets");
export const bodyMetrics = build("bodyMetrics");
export const habitLogs = build("habitLogs");
export const pantryItems = build("pantryItems");
export const programEnrollments = build("programEnrollments");
export const recipes = build("recipes");
export const recipeItems = build("recipeItems");
export const mealPlanEntries = build("mealPlanEntries");
export const shoppingItems = build("shoppingItems");
export const checkIns = build("checkIns");
export const chatMessages = build("chatMessages");
export const coachMemory = build("coachMemory");
export const progressPhotos = build("progressPhotos");
export const syncOps = build("syncOps");
export const deviceTokens = build("deviceTokens");
