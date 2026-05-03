import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const AGENT_TYPES = [
  "scoping",
  "dependencies",
  "risk",
  "status",
] as const;

export type AgentType = (typeof AGENT_TYPES)[number];

export function isAgentType(value: string): value is AgentType {
  return (AGENT_TYPES as readonly string[]).includes(value);
}

/** Prompts live in ../prompts relative to dist/ (package root). */
export function getSystemPrompt(agentType: AgentType): string {
  const base = join(__dirname, "..", "prompts", `${agentType}.md`);
  return readFileSync(base, "utf8");
}

export function getOutputSchemaHint(agentType: AgentType): string {
  return readFileSync(
    join(__dirname, "..", "prompts", `_schema-${agentType}.md`),
    "utf8",
  );
}
