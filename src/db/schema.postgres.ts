/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  primaryKey,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  varchar,
} from "drizzle-orm/pg-core";
import type { CollectionName } from "@/lib/storage/types";
import { SPEC, snake, type ColumnSpec } from "./spec";

function column(key: string, c: ColumnSpec) {
  const name = snake(key);
  const col: any = {
    str: () => varchar(name, { length: c.length ?? 255 }),
    text: () => text(name),
    longtext: () => text(name),
    day: () => varchar(name, { length: 10 }),
    ts: () => varchar(name, { length: 32 }),
    num: () => doublePrecision(name),
    int: () => integer(name),
    bool: () => boolean(name),
    json: () => jsonb(name),
  }[c.kind]();
  return c.required ? col.notNull() : col;
}

function build(collection: CollectionName) {
  const spec = SPEC[collection];
  const cols: Record<string, any> = {
    id: varchar("id", { length: 36 }).notNull(),
    userId: varchar("user_id", { length: 64 }).notNull(),
  };
  for (const [key, c] of Object.entries(spec.columns) as [string, ColumnSpec][])
    cols[key] = column(key, c);
  return pgTable(spec.table, cols, (t: any) => [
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
