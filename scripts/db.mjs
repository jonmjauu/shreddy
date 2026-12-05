#!/usr/bin/env node
// Runs drizzle-kit against the database in DATABASE_URL (SQLite when unset).
//   node scripts/db.mjs migrate    apply migrations
//   node scripts/db.mjs generate   create migrations for all three dialects after a schema change
//   node scripts/db.mjs studio     browse the data
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const cmd = process.argv[2] ?? "migrate";
const url = process.env.DATABASE_URL ?? "";
const dialect = /^postgres(ql)?:/i.test(url)
  ? "postgres"
  : /^(mysql|mariadb):/i.test(url)
    ? "mysql"
    : "sqlite";

const run = (d) => {
  if (d === "sqlite" && cmd !== "generate") {
    const file =
      url.replace(/^(file|sqlite):(\/\/)?/i, "") || "./data/shreddy.db";
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  }
  const r = spawnSync(
    "npx",
    ["drizzle-kit", cmd, "--config", `drizzle.${d}.config.ts`],
    { stdio: "inherit" },
  );
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (cmd === "generate") ["sqlite", "postgres", "mysql"].forEach(run);
else run(dialect);
