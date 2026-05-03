import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getProject,
  runAgent,
  updateProject,
  type AgentRun,
  type AgentType,
  type Project,
} from "../api.js";
import { stripFencedCodeBlocks } from "../stripCodeFences.js";

const AGENTS: { id: AgentType; label: string; blurb: string }[] = [
  {
    id: "scoping",
    label: "Scoping",
    blurb: "Charter, in/out of scope, milestones",
  },
  {
    id: "dependencies",
    label: "Dependencies",
    blurb: "Cross-team deps, critical path, owners",
  },
  { id: "risk", label: "Risk", blurb: "RAID-style register and mitigations" },
  {
    id: "status",
    label: "Status",
    blurb: "Exec summary, RAG, decisions needed",
  },
];

export default function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [agent, setAgent] = useState<AgentType>("risk");
  const [context, setContext] = useState("");
  const [message, setMessage] = useState(
    "Produce outputs for my current program state.",
  );
  const [lastOutput, setLastOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setErr(null);
    try {
      const data = await getProject(projectId);
      setProject(data.project);
      setRuns(data.agentRuns);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onRun() {
    if (!projectId) return;
    setLastOutput("");
    setRunning(true);
    setErr(null);
    try {
      const res = await runAgent(projectId, agent, message, context);
      if (res.status === "failed") {
        setErr(res.error);
      } else {
        const prose = stripFencedCodeBlocks(res.outputText);
        setLastOutput(
          prose ||
            (res.outputJson
              ? "Structured results were saved for this run (code block hidden here)."
              : "Nothing to show after removing code blocks; the full reply is still stored on the server."),
        );
        await load();
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  }

  async function onMarkComplete() {
    if (!projectId) return;
    setLifecycleBusy(true);
    setErr(null);
    try {
      await updateProject(projectId, {
        completedAt: new Date().toISOString(),
      });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLifecycleBusy(false);
    }
  }

  async function onReopen() {
    if (!projectId) return;
    setLifecycleBusy(true);
    setErr(null);
    try {
      await updateProject(projectId, { completedAt: null });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLifecycleBusy(false);
    }
  }

  if (!projectId) {
    return <p className="muted">Missing project id.</p>;
  }

  return (
    <>
      <p>
        <Link to="/">← Projects</Link>
      </p>
      {loading && <p className="muted">Loading project…</p>}
      {err && <p style={{ color: "var(--danger)" }}>{err}</p>}
      {project && (
        <div className="card">
          <h2>{project.name}</h2>
          {project.description && (
            <p className="muted">{project.description}</p>
          )}
          <dl
            className="muted"
            style={{
              marginTop: "0.75rem",
              display: "grid",
              gap: "0.35rem",
              fontSize: "0.88rem",
            }}
          >
            <div>
              <dt style={{ display: "inline", fontWeight: 600 }}>
                Program start:{" "}
              </dt>
              <dd style={{ display: "inline", margin: 0 }}>
                {new Date(project.startedAt).toLocaleString()}
              </dd>
            </div>
            {project.completedAt && (
              <div>
                <dt style={{ display: "inline", fontWeight: 600 }}>
                  Completed:{" "}
                </dt>
                <dd style={{ display: "inline", margin: 0 }}>
                  {new Date(project.completedAt).toLocaleString()}
                </dd>
              </div>
            )}
            {project.retentionExpiresAt && (
              <div>
                <dt style={{ display: "inline", fontWeight: 600 }}>
                  Data retained until:{" "}
                </dt>
                <dd style={{ display: "inline", margin: 0 }}>
                  {new Date(project.retentionExpiresAt).toLocaleString()}{" "}
                  (two years after completion; then purged by scheduled job)
                </dd>
              </div>
            )}
          </dl>
          <div className="row" style={{ marginTop: "0.75rem" }}>
            {!project.completedAt ? (
              <button
                type="button"
                className="secondary"
                disabled={lifecycleBusy}
                onClick={() => void onMarkComplete()}
              >
                Mark program complete
              </button>
            ) : (
              <button
                type="button"
                className="secondary"
                disabled={lifecycleBusy}
                onClick={() => void onReopen()}
              >
                Reopen program
              </button>
            )}
          </div>
        </div>
      )}

      <div className="card">
        <h2>Run an agent</h2>
        <div className="tabs">
          {AGENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={agent === a.id ? "active" : ""}
              onClick={() => setAgent(a.id)}
            >
              {a.label}
            </button>
          ))}
        </div>
        <p className="muted">{AGENTS.find((a) => a.id === agent)?.blurb}</p>
        <div className="grid two">
          <label>
            <div className="muted">Program context (optional)</div>
            <textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Teams, dates, constraints, links…"
            />
          </label>
          <label>
            <div className="muted">Request</div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
        </div>
        <div className="row" style={{ marginTop: "0.75rem" }}>
          <button type="button" disabled={running} onClick={() => void onRun()}>
            {running ? "Running…" : "Run agent"}
          </button>
        </div>
        {lastOutput && (
          <div style={{ marginTop: "1rem" }}>
            <div className="muted" style={{ marginBottom: "0.35rem" }}>
              Summary
            </div>
            <div className="mono">{lastOutput}</div>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Run history</h2>
        {runs.length === 0 && (
          <p className="muted">No runs yet for this project.</p>
        )}
        <ul className="job-list">
          {runs.map((r) => (
            <li key={r.id}>
              <div>
                <strong>{r.agentType}</strong>{" "}
                <span
                  className={
                    r.status === "completed"
                      ? "pill ok"
                      : r.status === "failed"
                        ? "pill fail"
                        : "pill run"
                  }
                >
                  {r.status}
                </span>
                <div className="muted mono" style={{ marginTop: "0.25rem" }}>
                  {r.id}
                </div>
              </div>
              <div className="muted" style={{ fontSize: "0.8rem" }}>
                {new Date(r.createdAt).toLocaleString()}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
