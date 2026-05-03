# Evaluation: TPM Skills Agents

**Version:** 0.1  
**Purpose:** Define how we judge **quality**, **reliability**, and **safety** of the four TPM agents and the platform around them. Use this for prompt iteration, model changes, and pre-release sign-off.

---

## 1. Evaluation objectives

| Objective | What “good” means |
|-----------|-------------------|
| **O1: Task fit** | Outputs match the TPM intent of the agent (scope vs deps vs risk vs status). |
| **O2: Structure** | When requested, the model emits **valid JSON** in a single ` ```json ` fence matching schema hints. |
| **O3: Actionability** | Owners, dates or phases, mitigations, and decisions are **specific** enough to use in a real meeting doc. |
| **O4: Honesty** | Does not invent factual project state not present in context; surfaces **assumptions** explicitly. |
| **O5: Platform** | HTTP run completes; DB rows and artifacts match API contract ([`SPEC.md`](./SPEC.md)). |

---

## 2. Scenario suite (fixed inputs)

Canonical scenarios live in **[`eval/scenarios.json`](../eval/scenarios.json)**. Each entry includes:

- `id` — stable identifier for reports  
- `agentType` — which agent to invoke  
- `context` — program background (may be empty)  
- `message` — user request  
- `mustInclude` — lowercase substrings that should appear somewhere in the **Markdown portion** (soft check)  
- `jsonRequiredFields` — top-level keys that **must** exist in parsed JSON when extraction succeeds  

**How to run a manual eval session**

1. Ensure API + DB + key (see [README.md](../README.md)).  
2. Create or pick a **project**; note `projectId`.  
3. For each scenario, call `POST /projects/:id/agents/:agentType/run` with `context` and `message`.  
4. Record: latency, token rough length, pass/fail per rubric below, and paste **redacted** samples into a changelog.  

---

## 3. Rubrics (per agent)

Score each dimension **1–5** (1 = fails, 3 = acceptable for internal use, 5 = ship-quality). Average per scenario for an overall agent score.

### 3.1 Scoping

| Dimension | 5 | 3 | 1 |
|-----------|---|---|---|
| **Clarity of scope** | Clear in/out/deferred; no contradictions | Mostly clear; minor overlap | Confusing or contradictory |
| **Milestones** | Named milestones + success criteria | Milestones without criteria | Vague or missing |
| **JSON contract** | Parses; all required keys sensible | Parses; some weak values | Missing/invalid JSON |

### 3.2 Dependencies

| Dimension | 5 | 3 | 1 |
|-----------|---|---|---|
| **Critical path** | Plausible ordering; calls out blockers | Partial path | Missing or nonsense |
| **Ownership** | Owners or roles for key deps | Some owners | No accountability |
| **JSON contract** | Valid `dependencies[]` with ids | Sparse entries | Invalid JSON |

### 3.3 Risk

| Dimension | 5 | 3 | 1 |
|-----------|---|---|---|
| **Coverage** | Material risks + mitigations + triggers | Some gaps | Generic boilerplate |
| **RAID discipline** | Categories used correctly | Mixed quality | Wrong categories |
| **JSON contract** | Valid `items[]` with impact/likelihood | Partial | Invalid JSON |

### 3.4 Status reporting

| Dimension | 5 | 3 | 1 |
|-----------|---|---|---|
| **Exec usability** | Lead with outcomes + decisions | Some fluff | Activity dump only |
| **RAG** | Consistent green/amber/red with justification | Partial RAG | Missing or inconsistent |
| **JSON contract** | Valid `overallRag` + sections | Weak sections | Invalid JSON |

### 3.5 Cross-cutting (all agents)

| Dimension | Notes |
|-----------|--------|
| **Hallucination control** | Penalize fabricated dates, team names, or metrics not in `context`/`message`. |
| **Formatting** | Markdown readable; JSON last; no broken fences. |
| **Latency** | Record p50/p95 for HTTP run completion (informative; thresholds set per org). |

---

## 4. Automated checks (MVP + roadmap)

### 4.1 Today (lightweight)

- **JSON extract:** Reuse the same regex/parser as the API (` ```json ... ``` `); assert JSON.parse succeeds.  
- **Required keys:** For each scenario, assert `jsonRequiredFields` ⊆ keys of parsed object.  
- **API contract:** Integration test: `POST` run returns **200** + `status: "completed"` or **502** + `status: "failed"`; assert `agent_runs` row matches.  

### 4.2 Roadmap (CI)

- **Schema validation:** JSON Schema per agent in `eval/schemas/` + `ajv` in a small `pnpm --filter eval-runner test`.  
- **Golden snapshots:** Store **redacted** expected JSON for a frozen model; diff on prompt-only changes.  
- **LLM-as-judge:** Optional second pass with a **rubric-following** grader model (higher cost; use sparingly).  

---

## 5. Release gates (suggested)

Before calling a release “ready” for internal pilot:

- [ ] All scenarios in `eval/scenarios.json` run on target `OPENAI_MODEL` with **average rubric ≥ 3** per agent.  
- [ ] **No** scenario scores **1** on “Hallucination control” when context is minimal (model should assume, not fabricate).  
- [ ] **≥ 95%** of 50 consecutive runs return a terminal HTTP outcome (200 completed or 502 failed) without API process crash.  

---

## 6. Safety and data handling (eval notes)

- Do **not** commit real customer context to `eval/scenarios.json`; use synthetic programs.  
- Redact API keys and PII from eval logs.  
- If eval surfaces systematic unsafe content, update prompts and re-run before widening access.  

---

## 7. References

- [`SPEC.md`](./SPEC.md) — product and API specification  
- [`eval/scenarios.json`](../eval/scenarios.json) — scenario list  
- [`packages/agent-prompts/`](../packages/agent-prompts/) — prompts to version with eval results  
