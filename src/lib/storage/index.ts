import "server-only";
/* eslint-disable @typescript-eslint/no-require-imports */
import path from "node:path";
import { ensureSqliteDir, parseDatabaseUrl } from "./connect";
import { SqlStore } from "./sql-store";
import * as sqliteTables from "@/db/schema.sqlite";
import * as postgresTables from "@/db/schema.postgres";
import * as mysqlTables from "@/db/schema.mysql";
import type { DataStore } from "./types";

const globalForStore = globalThis as unknown as { shreddyStore?: DataStore };

/**
 * The app's data store, created once per server process.
 * SQLite: the file is created and migrated automatically on first use.
 * Postgres / MySQL / MariaDB: run `npm run db:migrate` once after setting DATABASE_URL.
 */
export function getStore(): DataStore {
  if (globalForStore.shreddyStore) return globalForStore.shreddyStore;
  const { dialect, url } = parseDatabaseUrl(process.env.DATABASE_URL);
  let store: DataStore;

  if (dialect === "sqlite") {
    const Database = require("better-sqlite3");
    const { drizzle } = require("drizzle-orm/better-sqlite3");
    const { migrate } = require("drizzle-orm/better-sqlite3/migrator");
    ensureSqliteDir(url);
    const sqlite = new Database(url);
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");
    const db = drizzle(sqlite);
    migrate(db, {
      migrationsFolder: path.join(process.cwd(), "drizzle/sqlite"),
    });
    store = new SqlStore(db, sqliteTables as never, "sqlite");
  } else if (dialect === "postgres") {
    const pg = require("postgres");
    const postgres = pg.default ?? pg;
    const { drizzle } = require("drizzle-orm/postgres-js");
    // `prepare: false` keeps Supabase's transaction pooler happy.
    store = new SqlStore(
      drizzle(postgres(url, { prepare: false })),
      postgresTables as never,
      "postgres",
    );
  } else {
    const mysql = require("mysql2/promise");
    const { drizzle } = require("drizzle-orm/mysql2");
    store = new SqlStore(
      drizzle(mysql.createPool(url)),
      mysqlTables as never,
      "mysql",
    );
  }

  globalForStore.shreddyStore = store;
  return store;
}

export type { DataStore } from "./types";
