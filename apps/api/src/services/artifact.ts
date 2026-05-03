import type { AgentType } from "@tpm/agent-prompts";

/** Best-effort extract first ```json ... ``` block from model output. */
export function tryParseStructuredJson(
  fullText: string,
): Record<string, unknown> | null {
  const match = fullText.match(/```json\s*([\s\S]*?)```/i);
  if (!match) return null;
  try {
    return JSON.parse(match[1].trim()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function artifactTypeForAgent(agentType: AgentType): string {
  const map: Record<AgentType, string> = {
    scoping: "scope_draft",
    dependencies: "dependency_set",
    risk: "risk_register",
    status: "status_report",
  };
  return map[agentType];
}
