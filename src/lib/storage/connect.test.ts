import { describe, expect, it } from "vitest";
import { DEFAULT_SQLITE_PATH, parseDatabaseUrl } from "./connect";

describe("parseDatabaseUrl", () => {
  it("defaults to a local SQLite file", () => {
    expect(parseDatabaseUrl(undefined)).toEqual({
      dialect: "sqlite",
      url: DEFAULT_SQLITE_PATH,
    });
    expect(parseDatabaseUrl("")).toEqual({
      dialect: "sqlite",
      url: DEFAULT_SQLITE_PATH,
    });
  });
  it("accepts SQLite paths", () => {
    expect(parseDatabaseUrl("file:./my.db")).toEqual({
      dialect: "sqlite",
      url: "./my.db",
    });
    expect(parseDatabaseUrl("/srv/shreddy.sqlite")).toEqual({
      dialect: "sqlite",
      url: "/srv/shreddy.sqlite",
    });
  });
  it("detects Postgres, including Supabase", () => {
    const url =
      "postgresql://postgres.abc:pw@aws-0-eu.pooler.supabase.com:6543/postgres";
    expect(parseDatabaseUrl(url)).toEqual({ dialect: "postgres", url });
  });
  it("treats MariaDB as MySQL", () => {
    expect(parseDatabaseUrl("mariadb://u:p@localhost:3306/shreddy")).toEqual({
      dialect: "mysql",
      url: "mysql://u:p@localhost:3306/shreddy",
    });
  });
  it("rejects unknown schemes", () => {
    expect(() => parseDatabaseUrl("mongodb://x")).toThrow("DATABASE_URL");
  });
});
