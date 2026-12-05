# Shreddy

Healthy food choices, training programs and progress tracking in one place: log calories and macros, sets and reps, and body weight, and get guidance toward your goal.

Plan: [Shreddy: Implementation Plan](https://claude.ai/artifact/LziHCJg78Sshg6vbdCt7ft)

## Stack

Next.js (App Router) + TypeScript · Tailwind CSS · Supabase (Postgres + Auth) · Drizzle ORM · Vitest · deployed on Vercel.

## Getting started

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).
2. **Configure env vars:** `cp .env.example .env.local` and fill in the project URL, anon key and the transaction-pooler connection string.
3. **Enable sign-in:** in Supabase, go to Authentication > URL Configuration and add `http://localhost:3000/auth/callback` (plus your Vercel URL later) to the redirect URLs. Email magic links work out of the box; for Google, enable the Google provider under Authentication > Providers.
4. **Install and migrate:**
   ```bash
   npm install
   npm run db:migrate   # creates tables and row-level security policies
   ```
5. **Run it:** `npm run dev` and open http://localhost:3000.

Without env vars the app still runs and shows a setup notice.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` / `npm test` | Checks run in CI |
| `npm run db:generate` | New migration from `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:studio` | Browse the database |

## Project layout

```
src/
  app/(app)/        signed-in pages: Today, Food, Training, Body, Progress
  app/login, auth/  sign-in (magic link, Google), callback, sign-out
  db/schema.ts      database schema (metric units throughout)
  lib/nutrition/    calorie and macro target math (Mifflin-St Jeor)
  lib/supabase/     Supabase clients and session refresh
  proxy.ts          refreshes the session and guards signed-in routes
drizzle/            SQL migrations, including row-level security
```

## Deploying to Vercel

Import the repo in Vercel, add the three env vars, and every PR gets a preview URL. Add the preview and production `/auth/callback` URLs to Supabase's redirect list.
