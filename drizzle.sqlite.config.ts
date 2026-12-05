import { defineConfig } from "drizzle-kit";
import { parseDatabaseUrl } from "./src/lib/storage/connect";

export default defineConfig({
  schema: "./src/db/schema.sqlite.ts",
  out: "./drizzle/sqlite",
  dialect: "sqlite",
  dbCredentials: { url: parseDatabaseUrl(process.env.DATABASE_URL).url },
});
