const base = "/api";

export type AgentType = "scoping" | "dependencies" | "risk" | "status";

export type AgentRun = {
  id: string;
  projectId: string;
  agentType: string;
  status: string;
  inputJson: { message?: string; context?: string } | null;
  outputText: string | null;
  outputJson: Record<string, unknown> | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Project = {
  id: string;
  orgId: string;
  name: string;
  description: string | null;
  startedAt: string;
  completedAt: string | null;
  retentionExpiresAt: string | null;
  createdAt: string;
};

export async function listProjects(): Promise<Project[]> {
  const r = await fetch(`${base}/projects`);
  if (!r.ok) throw new Error(await r.text());
  const data = (await r.json()) as { projects: Project[] };
  return data.projects;
}

export async function createProject(body: {
  name: string;
  description?: string;
  startedAt?: string;
}): Promise<Project> {
  const r = await fetch(`${base}/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(await r.text());
  const data = (await r.json()) as { project: Project };
  return data.project;
}

export async function updateProject(
  projectId: string,
  body: { startedAt?: string; completedAt?: string | null },
): Promise<Project> {
  const r = await fetch(`${base}/projects/${projectId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(await r.text());
  const data = (await r.json()) as { project: Project };
  return data.project;
}

export async function getProject(projectId: string): Promise<{
  project: Project;
  agentRuns: AgentRun[];
  artifacts: unknown[];
}> {
  const r = await fetch(`${base}/projects/${projectId}`);
  if (!r.ok) throw new Error(await r.text());
  return r.json() as Promise<{
    project: Project;
    agentRuns: AgentRun[];
    artifacts: unknown[];
  }>;
}

export type RunAgentResponse =
  | {
      agentRunId: string;
      status: "completed";
      outputText: string;
      outputJson: Record<string, unknown> | null;
    }
  | { agentRunId: string; status: "failed"; error: string };

export async function runAgent(
  projectId: string,
  agentType: AgentType,
  message: string,
  context: string,
): Promise<RunAgentResponse> {
  const r = await fetch(`${base}/projects/${projectId}/agents/${agentType}/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, context }),
  });
  const text = await r.text();
  let data: RunAgentResponse;
  try {
    data = JSON.parse(text) as RunAgentResponse;
  } catch {
    throw new Error(text);
  }
  if (!r.ok) {
    if (
      typeof data === "object" &&
      data !== null &&
      "status" in data &&
      data.status === "failed" &&
      "agentRunId" in data
    ) {
      return data;
    }
    throw new Error(
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : text,
    );
  }
  return data;
}
