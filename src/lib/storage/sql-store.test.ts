/* eslint-disable @typescript-eslint/no-require-imports */
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { SqlStore } from "./sql-store";
import { exportAll, importAll } from "./transfer";
import type { BodyMetric, DataStore, Exercise, WorkoutSet } from "./types";
import { COLLECTIONS } from "./types";
import * as sqliteTables from "@/db/schema.sqlite";
import * as postgresTables from "@/db/schema.postgres";
import * as mysqlTables from "@/db/schema.mysql";

/**
 * One conformance suite for every database. SQLite always runs (in memory).
 * Postgres and MySQL/MariaDB run when TEST_POSTGRES_URL / TEST_MYSQL_URL point at an empty database.
 */
type Harness = {
  open(): Promise<{
    store: DataStore;
    other: DataStore;
    close(): Promise<void>;
  }>;
};

const migrations = (d: string) => path.join(process.cwd(), "drizzle", d);

const harnesses: Record<string, Harness | null> = {
  sqlite: {
    async open() {
      const Database = require("better-sqlite3");
      const { drizzle } = require("drizzle-orm/better-sqlite3");
      const { migrate } = require("drizzle-orm/better-sqlite3/migrator");
      const db = drizzle(new Database(":memory:"));
      migrate(db, { migrationsFolder: migrations("sqlite") });
      const tables = sqliteTables as never;
      return {
        store: new SqlStore(db, tables, "sqlite"),
        other: new SqlStore(db, tables, "sqlite", "someone-else"),
        close: async () => {},
      };
    },
  },
  postgres: process.env.TEST_POSTGRES_URL
    ? {
        async open() {
          const pg = require("postgres");
          const postgres = pg.default ?? pg;
          const { drizzle } = require("drizzle-orm/postgres-js");
          const { migrate } = require("drizzle-orm/postgres-js/migrator");
          const client = postgres(process.env.TEST_POSTGRES_URL, {
            onnotice: () => {},
          });
          const db = drizzle(client);
          await migrate(db, { migrationsFolder: migrations("postgres") });
          const tables = postgresTables as never;
          return {
            store: new SqlStore(db, tables, "postgres"),
            other: new SqlStore(db, tables, "postgres", "someone-else"),
            close: () => client.end(),
          };
        },
      }
    : null,
  mysql: process.env.TEST_MYSQL_URL
    ? {
        async open() {
          const mysql = require("mysql2/promise");
          const { drizzle } = require("drizzle-orm/mysql2");
          const { migrate } = require("drizzle-orm/mysql2/migrator");
          const pool = mysql.createPool(process.env.TEST_MYSQL_URL);
          const db = drizzle(pool);
          await migrate(db, { migrationsFolder: migrations("mysql") });
          const tables = mysqlTables as never;
          return {
            store: new SqlStore(db, tables, "mysql"),
            other: new SqlStore(db, tables, "mysql", "someone-else"),
            close: () => pool.end(),
          };
        },
      }
    : null,
};

const weigh = (
  id: string,
  measuredOn: string,
  weightKg: number,
): BodyMetric => ({
  id,
  measuredOn,
  weightKg,
  bodyFatPct: null,
  waistCm: null,
});

for (const [name, harness] of Object.entries(harnesses)) {
  describe.skipIf(!harness)(`SqlStore on ${name}`, () => {
    let store: DataStore;
    let other: DataStore;
    let close: () => Promise<void>;

    beforeAll(async () => {
      ({ store, other, close } = await harness!.open());
    });
    afterAll(async () => close?.());
    beforeEach(async () => {
      for (const c of COLLECTIONS)
        for (const r of await store.list(c)) await store.remove(c, r.id);
      for (const c of COLLECTIONS)
        for (const r of await other.list(c)) await other.remove(c, r.id);
    });

    it("puts, gets, lists and removes", async () => {
      await store.put("bodyMetrics", weigh("a", "2026-12-01", 80));
      await store.put("bodyMetrics", weigh("b", "2026-12-02", 79.6));
      expect(await store.get("bodyMetrics", "a")).toEqual(
        weigh("a", "2026-12-01", 80),
      );
      expect(await store.list("bodyMetrics")).toHaveLength(2);
      await store.remove("bodyMetrics", "a");
      expect(await store.get("bodyMetrics", "a")).toBeNull();
    });

    it("put replaces a record with the same id", async () => {
      await store.put("bodyMetrics", weigh("a", "2026-12-01", 80));
      await store.put("bodyMetrics", weigh("a", "2026-12-01", 81.25));
      expect(await store.list("bodyMetrics")).toEqual([
        weigh("a", "2026-12-01", 81.25),
      ]);
    });

    it("filters on exact values and null", async () => {
      await store.put("bodyMetrics", weigh("a", "2026-12-01", 80));
      await store.put("bodyMetrics", {
        ...weigh("b", "2026-12-02", 79.6),
        waistCm: 84,
      });
      expect(
        await store.list("bodyMetrics", { measuredOn: "2026-12-02" }),
      ).toHaveLength(1);
      expect(
        (await store.list("bodyMetrics", { waistCm: null })).map((r) => r.id),
      ).toEqual(["a"]);
      await expect(
        store.list("bodyMetrics", { nope: 1 } as never),
      ).rejects.toThrow("Unknown field");
    });

    it("round-trips booleans and JSON arrays", async () => {
      const ex: Exercise = {
        id: "squat",
        name: "Back squat",
        primaryMuscle: "quads",
        secondaryMuscles: ["glutes", "hamstrings"],
        equipment: "barbell",
        instructions: null,
        createdAt: "2026-12-05T10:00:00.000Z",
      };
      const set: WorkoutSet = {
        id: "s1",
        workoutId: "w1",
        exerciseId: "squat",
        setNo: 1,
        reps: 5,
        weightKg: 102.5,
        rpe: 8.5,
        isWarmup: true,
      };
      await store.put("exercises", ex);
      await store.put("workoutSets", set);
      expect(await store.get("exercises", "squat")).toEqual(ex);
      expect(await store.get("workoutSets", "s1")).toEqual(set);
    });

    it("keeps each owner's data separate", async () => {
      await store.put("bodyMetrics", weigh("a", "2026-12-01", 80));
      expect(await other.list("bodyMetrics")).toEqual([]);
      expect(await other.get("bodyMetrics", "a")).toBeNull();
    });

    it("rejects records missing required fields", async () => {
      await expect(
        store.put("bodyMetrics", { id: "x" } as BodyMetric),
      ).rejects.toThrow("required");
    });

    it("export from one store imports into another", async () => {
      await store.put("bodyMetrics", weigh("a", "2026-12-01", 80));
      const file = JSON.parse(JSON.stringify(await exportAll(store)));
      expect(await importAll(other, file)).toBe(1);
      expect(await other.list("bodyMetrics")).toEqual([
        weigh("a", "2026-12-01", 80),
      ]);
      await expect(importAll(other, { hello: "world" })).rejects.toThrow(
        "Not a Shreddy export file",
      );
    });
  });
}
