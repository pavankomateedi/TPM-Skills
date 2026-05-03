import { Link, Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home.js";
import ProjectPage from "./pages/ProjectPage.js";

export default function App() {
  return (
    <div className="layout">
      <header className="app-header">
        <Link to="/">
          <h1>TPM Agents</h1>
        </Link>
        <span className="muted">Scoping · Dependencies · Risk · Status</span>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/projects/:projectId" element={<ProjectPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
