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

Storage tests always run on SQLite. Set `TEST_POSTGRES_URL` and/or `TEST_MYSQL_URL` (empty databases) to run the same suite on Postgres and MySQL/MariaDB; CI does both.

## Project layout

```
src/
  app/(app)/          pages: Today, Food, Training, Body, Progress, Settings
  app/api/            export / import
  app/login/          optional password sign-in
  db/spec.ts          the schema, defined once
  db/schema.*.ts      SQLite, Postgres and MySQL tables built from the spec
  lib/storage/        DataStore interface, SQL implementation, DATABASE_URL parsing, export/import
  lib/nutrition/      calorie and macro target math (Mifflin-St Jeor)
  proxy.ts            password gate
drizzle/<dialect>/    SQL migrations per database
```
