# Specification: TPM Skills Agents

**Version:** 0.1  
**Status:** Draft (living)  
**Scope:** Web-first TPM assistant platform with four specialized agents, single HTTP agent runs, persisted runs and artifacts.

---

## 1. Purpose

Help Technical Program Managers (TPMs) and delivery leads **produce consistent, reviewable work products** across:

- **Scoping** — charters, in/out of scope, milestones, open questions  
- **Dependencies** — cross-team/system/vendor dependencies, critical path, owners  
- **Risk** — RAID-style items, mitigations, escalation triggers  
- **Status reporting** — exec-ready summaries, RAG-style signals, decisions needed  

The system must be usable from **browsers** today and align with a path to **mobile** (PWA / native shells) without exposing LLM keys on clients.

---

## 2. Goals and non-goals

### 2.1 Goals (MVP)

| ID | Goal |
|----|------|
| G1 | Run any of four agents against a **project** with optional **program context** and a **user request**. |
| G2 | **Agent runs** complete in one **HTTP request/response**; persist final text + parsed structured JSON when present. |
| G3 | Persist **agent runs** and **artifacts** (structured outputs) in Postgres for audit and reuse. |
| G4 | Shared **prompt packs** in-repo (`@tpm/agent-prompts`) are the single source of truth for agent behavior and output shape hints. |
| G5 | Enforce **data retention**: keep project data from **start** through **two years after completion**, then allow purge ([`DATA_RETENTION.md`](./DATA_RETENTION.md)). |

### 2.2 Non-goals (MVP)

- Full multi-tenant auth, SSO, or RBAC (reserved for later).  
- Deep two-way sync with Jira/Linear/Asana (optional future phase).  
- Native iOS/Android store apps (PWA + documented native path is sufficient for MVP).  
- Automatic scheduling of reports or cron-driven agents (manual/on-demand only).  

---

## 3. Personas

| Persona | Needs |
|---------|--------|
| **TPM / Program lead** | Fast drafts of scope, deps, risks, status; editable Markdown + structured JSON. |
| **Engineering manager** | Clear dependency owners and critical path language. |
| **Exec stakeholder** | Short exec summary, explicit decisions and RAG. |

---

## 4. Agent catalog

Each agent is a **profile**: system instructions + schema hint + user message assembly (see `@tpm/agent-prompts`).

| Agent | `agentType` | Primary artifact `type` (when JSON parses) |
|-------|-------------|-----------------------------------------------|
| Scoping | `scoping` | `scope_draft` |
| Dependencies | `dependencies` | `dependency_set` |
| Risk | `risk` | `risk_register` |
| Status | `status` | `status_report` |

**Structured output contract:** Model responses should end with a single fenced `json` block matching the `_schema-<agent>.md` hints. The API **best-effort** parses that block into `output_json` and creates an **artifact** row when parsing succeeds.

---

## 5. Functional requirements

### 5.1 Projects

- **FR-P1** List **active** projects (`GET /projects`) — excludes rows past `retention_expires_at` (until hard-deleted by purge).  
- **FR-P2** Create project (`POST /projects` with `name`, optional `description`, optional `startedAt` ISO). `started_at` defaults to now.  
- **FR-P3** Get project detail with recent runs and artifacts (`GET /projects/:projectId`) — **404** if missing or past retention.  
- **FR-P4** Update lifecycle (`PATCH /projects/:projectId`): optional `startedAt`; optional `completedAt` (ISO string sets completion + **two-year** `retention_expires_at`, or `null` reopens and clears retention).  

### 5.1a Data retention (summary)

- Fields on `projects`: `started_at`, `completed_at`, `retention_expires_at` (see [`apps/api/src/db/schema.ts`](../apps/api/src/db/schema.ts)).  
- **`retention_expires_at`** is set when **`completed_at`** is set; cleared when the program is reopened.  
- Purge script removes projects with `retention_expires_at <= now()` and cascades child data.  
- Full policy: [`DATA_RETENTION.md`](./DATA_RETENTION.md).  

### 5.2 Agent execution

- **FR-A1** Run agent: `POST /projects/:projectId/agents/:agentType/run` with body `{ message, context? }`.  
- **FR-A2** On success: JSON `{ agentRunId, status: "completed", outputText, outputJson }` with HTTP **200**.  
- **FR-A3** On LLM/runtime failure: JSON `{ agentRunId, status: "failed", error }` with HTTP **502**; `agent_runs.status` is `failed`.  
- **FR-A4** Run transitions: `running` → `completed` | `failed` within the same request.  

### 5.3 Persistence

- **FR-D1** Every run stored in `agent_runs` with `input_json`, `output_text`, optional `output_json`, `error`, timestamps.  
- **FR-D2** On successful structured parse after completion, insert `artifacts` linked to `project_id`.  

### 5.4 Web client

- **FR-W1** Project list and create project.  
- **FR-W2** Project workspace: tabs for four agents; context + request fields.  
- **FR-W3** Run agent button; display last result text; show run history.  

---

## 6. Non-functional requirements

| ID | Requirement |
|----|-------------|
| NFR-1 | **Secrets:** LLM API keys only on server (`apps/api/.env`), never shipped to browsers or mobile shells. |
| NFR-2 | **Observability:** API logs agent errors; failed runs store `error` on `agent_runs`. |
| NFR-3 | **Local dev:** Docker Compose provides Postgres; `drizzle-kit push` applies schema. |
| NFR-4 | **CORS:** Permissive in dev; production must restrict `origin` to known web origins. |
| NFR-5 | **PWA:** Installable manifest + icons; service worker in production build (see `apps/web` + `docs/MOBILE_AND_PUSH.md`). |

---

## 7. Data model (summary)

Entities: `organizations`, `users`, `projects`, `artifacts`, `agent_runs`.  
`artifacts` and `agent_runs` reference `projects` with **`ON DELETE CASCADE`** for retention purges.  
See [`apps/api/src/db/schema.ts`](../apps/api/src/db/schema.ts) for fields.

**Seed:** Default org + sample project on first API boot (`apps/api/src/seed.ts`) so the UI is usable immediately.

---

## 8. API surface (summary)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Liveness |
| GET | `/projects` | List projects |
| POST | `/projects` | Create project |
| PATCH | `/projects/:projectId` | Lifecycle (`startedAt`, `completedAt`) |
| GET | `/projects/:projectId` | Project + runs + artifacts |
| POST | `/projects/:projectId/agents/:agentType/run` | Run agent (JSON response) |

---

## 9. Dependencies and configuration

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection string |
| `OPENAI_API_KEY` | LLM access |
| `OPENAI_MODEL` | Optional override (default `gpt-4o-mini`) |
| `PORT` | API port (default `3000`) |

---

## 10. Future extensions (out of MVP)

- Auth (JWT/OIDC), org isolation, per-user quotas.  
- Push notifications when long-running or scheduled work completes (FCM/APNs).  
- External PM tool links and sync.  
- Golden-file regression eval in CI (see [`EVAL.md`](./EVAL.md)).  

---

## 11. References

- [README.md](../README.md) — runbook  
- [MOBILE_AND_PUSH.md](./MOBILE_AND_PUSH.md) — PWA / native path  
- [`packages/agent-prompts`](../packages/agent-prompts/) — prompts and schema hints  
