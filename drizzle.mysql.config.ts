import { defineConfig } from "drizzle-kit";
import { parseDatabaseUrl } from "./src/lib/storage/connect";

export default defineConfig({
  schema: "./src/db/schema.mysql.ts",
  out: "./drizzle/mysql",
  dialect: "mysql",
  dbCredentials: { url: parseDatabaseUrl(process.env.DATABASE_URL).url },
});
