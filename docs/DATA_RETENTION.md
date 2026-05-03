# Data retention

## Policy

| Phase | What is kept |
|-------|----------------|
| **Active program** | From **`started_at`** (defaults to project creation) through all agent runs and artifacts until the program is marked **complete**. |
| **After completion** | All project data remains for **two calendar years** from **`completed_at`**, ending at **`retention_expires_at`**. |
| **After `retention_expires_at`** | The project row is **hard-deleted**; **`agent_runs`** and **`artifacts`** for that project are removed (**ON DELETE CASCADE**). |

While a program is **not** complete, `retention_expires_at` is **null** (no automatic end date).

The retention window length is defined in code as **`RETENTION_YEARS_AFTER_COMPLETE`** in [`apps/api/src/retention.ts`](../apps/api/src/retention.ts) (currently **2**).

## API behavior

- **`GET /projects`** and **`GET /projects/:id`** only return projects that are **not** past `retention_expires_at` (expired rows stay hidden until purged).
- **`PATCH /projects/:id`** can set **`completedAt`** (ISO string) to start the post-completion clock, or **`null`** to reopen and clear retention.
- **`POST .../agents/.../run`** is rejected with **404** if the project is missing or past retention.
- **`POST /projects`** accepts optional **`startedAt`** (ISO) to backdate program start.

## Purge job

Run periodically (e.g. daily cron or GitHub Actions) against production:

```bash
pnpm run purge:expired
```

This executes [`apps/api/src/scripts/purge-expired-projects.ts`](../apps/api/src/scripts/purge-expired-projects.ts), which deletes any project where `retention_expires_at <= now()`.

Ensure **`DATABASE_URL`** (and `.env` loading) is available in the job environment.

## Operational notes

- **Backups:** If you need data beyond the two-year post-completion window, export or snapshot Postgres **before** the purge job runs.
- **Legal hold:** If litigation or audit requires a longer hold, extend retention in product (e.g. add `legal_hold_until`) before relying on this default policy.
