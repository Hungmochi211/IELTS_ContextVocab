import { z } from "zod";

export class AiStructuredOutputError extends Error {
  readonly causeError?: unknown;
  constructor(message: string, causeError?: unknown) {
    super(message);
    this.name = "AiStructuredOutputError";
    this.causeError = causeError;
  }
}

/**
 * Extracts raw JSON from LLM output that may wrap JSON inside Markdown fences
 * or include leading/trailing prose.
 */
export function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  const firstObj = trimmed.indexOf("{");
  const firstArr = trimmed.indexOf("[");
  const starts = [firstObj, firstArr].filter((i) => i >= 0);
  if (starts.length === 0) return trimmed;

  const start = Math.min(...starts);
  const openChar = trimmed[start];
  const closeChar = openChar === "{" ? "}" : "]";
  const end = trimmed.lastIndexOf(closeChar);

  if (end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

export function parseStructuredJson<TSchema extends z.ZodTypeAny>(
  rawText: string,
  schema: TSchema
): z.infer<TSchema> {
  const jsonCandidate = extractJsonString(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonCandidate);
  } catch (err) {
    throw new AiStructuredOutputError(
      `Invalid JSON returned by AI provider: ${(err as Error).message}`,
      err
    );
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    throw new AiStructuredOutputError(
      `AI JSON failed schema validation: ${issues}`,
      result.error
    );
  }

  return result.data;
}

export async function withStructuredRetry<TSchema extends z.ZodTypeAny>(
  invoke: (attempt: number, lastError?: string) => Promise<string>,
  schema: TSchema,
  maxRetries = 2,
  shouldRetry: (err: unknown) => boolean = () => true
): Promise<z.infer<TSchema>> {
  let lastError: unknown;
  let lastErrorMessage: string | undefined;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      const raw = await invoke(attempt, lastErrorMessage);
      return parseStructuredJson(raw, schema);
    } catch (err) {
      lastError = err;
      lastErrorMessage = err instanceof Error ? err.message : String(err);
      if (!shouldRetry(err) || attempt > maxRetries) break;
    }
  }

  throw new AiStructuredOutputError(
    `Structured AI call failed after ${maxRetries + 1} attempts: ${lastErrorMessage}`,
    lastError
  );
}
