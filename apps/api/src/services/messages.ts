import {
  getOutputSchemaHint,
  getSystemPrompt,
  type AgentType,
} from "@tpm/agent-prompts";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

export function buildMessages(
  agentType: AgentType,
  userMessage: string,
  context?: string,
): ChatCompletionMessageParam[] {
  const system = `${getSystemPrompt(agentType)}

---

Structured output guidance (follow exactly):

${getOutputSchemaHint(agentType)}
`;
  const userParts: string[] = [];
  if (context?.trim()) {
    userParts.push(`## Program context\n\n${context.trim()}`);
  }
  userParts.push(`## Request\n\n${userMessage.trim()}`);
  return [
    { role: "system", content: system },
    { role: "user", content: userParts.join("\n\n") },
  ];
}
