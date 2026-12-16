# Operational Risk Monitoring

A React, Express, and PostgreSQL application for recording operational events, calculating risk scores, creating alerts, and tracking audit-log actions.

## Prerequisites

- Node.js 18 or newer
- PostgreSQL 14 or newer

## Setup

1. Install the server dependencies from the repository root:

   ```bash
   npm install
   ```

2. Install the client dependencies:

   ```bash
   npm --prefix client install
   ```

3. Copy the environment template and replace its placeholders with local values:

   ```bash
   Copy-Item .env.example .env
   ```

   `.env` is ignored by Git and must not be committed.

4. Create an empty PostgreSQL database whose name matches `DB_NAME` in `.env`.

5. Apply the pending migrations to that database:

   ```bash
   npm run db:migrate
   ```

   The migration runner creates a `schema_migrations` bookkeeping table, reads all `.sql` files in `database/migrations` in filename order, and records each file only after it succeeds. It skips already recorded files, so it is safe to rerun. Each pending migration runs in its own transaction; if one fails, that migration is rolled back and later migrations are not attempted.

   The current migrations create the `users`, `operational_events`, `alerts`, and `audit_logs` tables and then harden selected nullable columns. Do not run the command against a database unless you intend to apply these changes to that database.

6. Start the API and client in separate terminals:

   ```bash
   npm run dev
   npm --prefix client run dev
   ```

The API listens on `http://localhost:3000`; Vite normally serves the client on `http://localhost:5173`.

## Environment settings

| Setting | Purpose |
| --- | --- |
| `PORT` | Express API port |
| `DB_HOST` | PostgreSQL host |
| `DB_PORT` | PostgreSQL port |
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_NAME` | PostgreSQL database name |
| `JWT_SECRET` | Secret used to sign login tokens |

## Schema assumptions

The original tracked SQL file was empty, so the initial migration is based only on columns referenced by the current server code. It assumes serial integer IDs, timestamp defaults, an `OPEN` default for new alerts, an `ANALYST` default for users' existing `role` field, and cascading deletion of alerts when their event is deleted. It does not add any new application tables or features.
