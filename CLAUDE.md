@AGENTS.md

## Shreddy conventions

- Store all quantities metric (kg, cm, g, kcal, ml); convert only for display.
- Server code reads the user through `getCurrentUser()` in `src/lib/auth.ts` and always filters queries by `user_id` (the Drizzle connection bypasses RLS).
- `cacheComponents` is on: anything that reads cookies or the session goes behind a `<Suspense>` boundary.
- Schema changes: edit `src/db/schema.ts`, then `npm run db:generate`. Add RLS policies for new user-owned tables in a custom migration.
- Run `npm run lint && npm run typecheck && npm test` before pushing.
