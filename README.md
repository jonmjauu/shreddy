# Shreddy

Healthy food choices, training programs and progress tracking in one place: log calories and macros, sets and reps, and body weight, and get guidance toward your goal.

Plan: [Shreddy: Implementation Plan](https://claude.ai/artifact/LziHCJg78Sshg6vbdCt7ft)

## Features

- **Today:** calories and macros left, quick-add per meal, training, weight trend, water.
- **Food:** search Open Food Facts and USDA, barcode lookup (camera scan where supported), custom foods, recent foods, copy previous day.
- **Training:** 38-exercise library plus your own, routines, workout logging with last-time hints, rest timer, PR alerts.
- **Body:** daily weigh-ins with a 7-day average, waist, water.
- **Progress:** weight chart, weekly weight trend, weekly calories, protein and training volume.
- **Goal:** calorie and macro targets from Mifflin-St Jeor and your goal rate.
- **Pantry:** add what you have (e.g. "300 g entrecôte") with best-before dates; pairing and meal ideas update as you add, use expiring items first, and log a meal in one tap (optionally using up the pantry).
- **Today's gap:** what's left of calories and protein, with foods or meals to close it, plus "use soon" warnings.
- **Photo estimates:** snap a meal, review the estimated foods and grams, log them.
- **Smart training:** suggested weight and reps for every exercise (add load when you hit all reps, repeat when you miss, deload 10 % after three stalled sessions), exercise swaps for busy equipment or injuries, and guided programs (beginner full body, push/pull/legs, 5×5, upper/lower) with built-in deload weeks.
- **Meal prep:** a 7-day plan from your targets, pantry and saved recipes that batch-cooks lunches and dinners; the shopping list is what the plan needs minus your pantry, and ticked items move into the pantry. Recipes with per-serving macros; save any pantry idea as a recipe.
- **Weekly check-in:** compares your real weight trend and intake with your goal rate and suggests a new calorie target (at most ±250 kcal a week).
- **AI coach:** chat that answers from your own logs. Every message is stored in your database and the coach remembers all of them: the latest 20 verbatim, older ones in a running long-term summary, and older messages that match a new question quoted back word for word.
- **Habits:** sleep, steps, water and mood with streaks and a 0–100 daily score.
- **Progress photos:** private photos stored in your own database next to weight and waist, with before/after per pose. Never sent to AI.
- **Device imports:** steps, sleep and weight from Apple Health (export.zip), Google Fit (Takeout) and Garmin (data export) or any CSV. Files are read in the browser; only daily numbers are uploaded.
- **Offline:** installable app (PWA). Quick log works without a connection and syncs when you're back online.
- **Backups:** automatic scheduled backups plus a download/restore in Settings.

## Stack

Next.js (App Router) + TypeScript · Tailwind CSS · Drizzle ORM · Vitest.

Data is stored in **SQLite by default** (a local file, zero setup). Point `DATABASE_URL` at **PostgreSQL / Supabase** or **MySQL / MariaDB** to use one of those instead; the schema and features are identical.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. A SQLite database is created at `./data/shreddy.db` on first use.

## Choosing a database

Copy `.env.example` to `.env.local` and set `DATABASE_URL`:

| Database | `DATABASE_URL` | Setup |
| --- | --- | --- |
| SQLite (default) | unset, or `file:./path/to.db` | Nothing: created and migrated automatically |
| PostgreSQL / Supabase | `postgresql://user:pass@host:5432/db` | `npm run db:migrate` once |
| MySQL / MariaDB | `mysql://user:pass@host:3306/db` (or `mariadb://…`) | `npm run db:migrate` once |

For Supabase, use the transaction pooler connection string from Project settings > Database.

**Moving between databases:** Settings > Export data downloads everything as JSON; Import on the new install loads it.

## Other settings

| Variable | What it does |
| --- | --- |
| `APP_TIMEZONE` | IANA time zone that decides what "today" is, e.g. `Europe/Oslo` (default: server time zone) |
| `USDA_API_KEY` | Free [USDA key](https://fdc.nal.usda.gov/api-key-signup) for more food searches (`DEMO_KEY` otherwise) |
| `BACKUP_DIR` | Where backups go (default `./data/backups`) |
| `BACKUP_INTERVAL_HOURS` | Hours between automatic backups, `0` turns them off (default `24`) |
| `BACKUP_KEEP` | How many backups to keep (default `14`) |

## Backups

The server saves a full JSON backup every `BACKUP_INTERVAL_HOURS` (checked hourly, so restarts don't skip one) and keeps the newest `BACKUP_KEEP`. Backups work the same for SQLite, Postgres and MySQL, and restore through Settings > Import. Settings also has "Back up now" and download links. For cron or before upgrades, run `npm run backup` against the running app (`SHREDDY_URL` defaults to `http://localhost:3000`). On serverless hosts the file system isn't persistent: use your database's own backups there.

## Offline use

Install Shreddy from the browser ("Add to Home Screen"). Pages you've opened stay readable offline, and **Quick log** (weight, water, food, sets, sleep/steps/mood) saves entries on the device and syncs them when you're back online. Each entry is applied exactly once, even if a sync is retried. Signing out clears saved pages from the device.

## AI features (optional)

Meal ideas, meal prep plans, the coach and photo estimates can use an LLM through [OpenRouter](https://openrouter.ai). Set `OPENROUTER_API_KEY`; without it, meal ideas fall back to built-in pairing rules and photo estimates are off.

Every request asks OpenRouter to route only to providers that **don't collect prompts for training** and **keep zero data** (`provider.data_collection: "deny"`, `provider.zdr: true`), and that support the JSON schema (`require_parameters: true`). For a belt-and-braces setup, also enable ZDR in your [OpenRouter privacy settings](https://openrouter.ai/settings/privacy).

| Variable | Default | Used for |
| --- | --- | --- |
| `OPENROUTER_MODEL` | `openai/gpt-oss-20b` | Meal ideas, meal prep plans, coach chat and coach memory |
| `OPENROUTER_VISION_MODEL` | `qwen/qwen3.6-35b-a3b` | Photo estimates (cheap, image input) |

If a model has no compliant provider, OpenRouter returns an error and Shreddy falls back to built-in ideas; pick another model from [openrouter.ai/models?zdr=true](https://openrouter.ai/models?zdr=true).

## Password protection

Set `APP_PASSWORD` to require a password before anyone can open the app. Leave it unset for no login (fine on your own machine or home network).

## Hosting

- **Your own server, a VPS, a Raspberry Pi or Docker:** SQLite works well; keep `./data` on persistent storage and back it up.
- **Vercel or other serverless hosts:** the file system isn't persistent, so use Postgres/Supabase or MySQL there.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` / `npm test` | Checks run in CI |
| `npm run db:generate` | New migrations for all three databases after editing `src/db/spec.ts` |
| `npm run db:migrate` | Apply migrations to the database in `DATABASE_URL` |
| `npm run db:studio` | Browse the database |
| `npm run backup` | Make a backup now (the app must be running) |

Storage tests always run on SQLite. Set `TEST_POSTGRES_URL` and/or `TEST_MYSQL_URL` (empty databases) to run the same suite on Postgres and MySQL/MariaDB; CI does both.

## Project layout

```
src/
  app/(app)/          pages: Today, Quick log, Food, Meal prep, Pantry, Training, Coach, Habits, Body, Progress, Settings
  app/api/            export / import, sync (offline queue), backups, photos, ideas
  app/login/          optional password sign-in
  db/spec.ts          the schema, defined once
  db/schema.*.ts      SQLite, Postgres and MySQL tables built from the spec
  lib/storage/        DataStore interface, SQL implementation, DATABASE_URL parsing, export/import
  lib/nutrition/      calorie and macro target math (Mifflin-St Jeor)
  proxy.ts            password gate
drizzle/<dialect>/    SQL migrations per database
```
