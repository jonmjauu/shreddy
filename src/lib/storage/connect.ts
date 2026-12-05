import fs from "node:fs";
import path from "node:path";
import type { Dialect } from "./types";

export const DEFAULT_SQLITE_PATH = "./data/shreddy.db";

/** Picks the database from DATABASE_URL. Unset means a local SQLite file. */
export function parseDatabaseUrl(url: string | undefined): {
  dialect: Dialect;
  url: string;
} {
  if (!url || url.trim() === "")
    return { dialect: "sqlite", url: DEFAULT_SQLITE_PATH };
  if (/^postgres(ql)?:\/\//i.test(url)) return { dialect: "postgres", url };
  if (/^(mysql|mariadb):\/\//i.test(url))
    return { dialect: "mysql", url: url.replace(/^mariadb:/i, "mysql:") };
  if (/^(file:|sqlite:)/i.test(url) || /\.(db|sqlite3?)$/i.test(url)) {
    return {
      dialect: "sqlite",
      url: url.replace(/^(file|sqlite):(\/\/)?/i, ""),
    };
  }
  throw new Error(
    "DATABASE_URL must start with postgres://, mysql://, mariadb:// or file: (or be unset for SQLite)",
  );
}

export function ensureSqliteDir(file: string) {
  if (file !== ":memory:")
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
}
