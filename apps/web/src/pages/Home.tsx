import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createProject, listProjects, type Project } from "../api.js";

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      setProjects(await listProjects());
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setErr(null);
    try {
      await createProject({ name: name.trim() });
      setName("");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <div className="card">
        <h2>New program</h2>
        <form onSubmit={onCreate} className="grid">
          <input
            placeholder="Program name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="row">
            <button type="submit" disabled={creating}>
              {creating ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2>Projects</h2>
        {loading && <p className="muted">Loading…</p>}
        {err && <p style={{ color: "var(--danger)" }}>{err}</p>}
        {!loading && projects.length === 0 && (
          <p className="muted">
            No projects yet. Start Postgres (`docker compose up -d`), run API
            migrations, then refresh.
          </p>
        )}
        <ul className="job-list">
          {projects.map((p) => (
            <li key={p.id}>
              <Link to={`/projects/${p.id}`}>{p.name}</Link>
              <span className="muted mono">{p.id.slice(0, 8)}…</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
