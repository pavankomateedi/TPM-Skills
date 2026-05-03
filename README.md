# TPM Skills Agents

Monorepo for **Technical Program Management** agents: **scoping**, **dependencies**, **risk**, and **status reporting**. Includes a **Fastify** API (single request/response agent runs), **Postgres** persistence, shared **prompt packs**, and a **Vite + React** web client (PWA-ready).

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io/installation) 9+ (or run commands via `npx pnpm@9.15.0`)
- Docker (optional) for local Postgres: see [`docker-compose.yml`](docker-compose.yml)
- An [OpenAI](https://platform.openai.com/) API key for LLM calls

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Start Postgres (example):

   ```bash
   docker compose up -d
   ```

3. Configure the API — copy [`apps/api/.env.example`](apps/api/.env.example) to `apps/api/.env` and set at least `OPENAI_API_KEY`.

4. Apply the database schema:

   ```bash
   pnpm run db:push
   ```

   After schema changes, run **`db:push`** again so migrations apply.

5. Run API and web:

   ```bash
   pnpm run dev
   ```

   - API: `http://127.0.0.1:3000` (proxied from the web app as `/api`)
   - Web: `http://127.0.0.1:5173`

On first API start, a **default org**, **dev user**, and **sample project** are created so you can try agents immediately.

## Data retention

Programs keep all runs and artifacts from **`started_at`** until **two years after `completed_at`**. Schedule **`pnpm run purge:expired`** (daily in production) to hard-delete expired projects. Details: [`docs/DATA_RETENTION.md`](docs/DATA_RETENTION.md).

## Mobile and push

See [`docs/MOBILE_AND_PUSH.md`](docs/MOBILE_AND_PUSH.md) for PWA usage on iOS/Android browsers and a path to **Capacitor** / **Expo** + push notifications.

## Layout

| Path | Role |
|------|------|
| [`docs/SPEC.md`](docs/SPEC.md) | Product / technical specification |
| [`docs/DATA_RETENTION.md`](docs/DATA_RETENTION.md) | Retention policy and purge job |
| [`docs/EVAL.md`](docs/EVAL.md) | Evaluation rubrics, release gates, scenario suite |
| [`eval/scenarios.json`](eval/scenarios.json) | Fixed eval scenarios (inputs + soft checks) |
| [`apps/api`](apps/api) | REST API and agent execution |
| [`apps/web`](apps/web) | Responsive UI, PWA manifest |
| [`packages/agent-prompts`](packages/agent-prompts) | System prompts + JSON schema hints |
