@AGENTS.md

## Shreddy conventions

- Storage: SQLite by default, Postgres/Supabase or MySQL/MariaDB via `DATABASE_URL`. All data access goes through `getStore()` (`src/lib/storage`), never a dialect-specific query in app code.
- Schema changes: edit `src/lib/storage/types.ts` and `src/db/spec.ts` together, then `npm run db:generate` (writes migrations for all three dialects). Keep column kinds portable (strings for ids, days and timestamps; doubles; JSON for arrays).
- Store all quantities metric (kg, cm, g, kcal, ml); convert only for display.
- Every table has `user_id` and a (user_id, id) primary key; `SqlStore` scopes every query to the owner. Single-user installs use `DEFAULT_USER`.
- `cacheComponents` is on: anything reading cookies, env at request time, or the database goes behind `<Suspense>` (use `await connection()` for request-time env reads).
- Run `npm run lint && npm run typecheck && npm test` before pushing. Set `TEST_POSTGRES_URL` / `TEST_MYSQL_URL` to cover those databases locally.
