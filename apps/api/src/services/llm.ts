import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error(
      "OPENAI_API_KEY is not set. Add it to apps/api/.env for LLM calls.",
    );
  }
  if (!client) {
    client = new OpenAI({ apiKey: key });
  }
  return client;
}

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

export async function completeChat(
  messages: ChatCompletionMessageParam[],
): Promise<string> {
  const openai = getOpenAI();
  const res = await openai.chat.completions.create({
    model: MODEL,
    messages,
  });
  const text = res.choices[0]?.message?.content ?? "";
  return text;
}
