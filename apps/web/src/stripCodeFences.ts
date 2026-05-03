/**
 * Remove fenced code blocks (``` ... ```) from model output for display.
 * Keeps surrounding Markdown/prose.
 */
export function stripFencedCodeBlocks(text: string): string {
  const without = text.replace(/```[\w]*\s*[\s\S]*?```/g, "");
  return without.replace(/\n{3,}/g, "\n\n").trim();
}
