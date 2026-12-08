import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { withStructuredRetry } from "./json-parser";
import {
  BatchVocabEnrichmentSchema,
  ContextLookupResultSchema,
  DiarizedTranscriptSchema,
  OcrResultSchema,
  PreHighlightOutputSchema,
  QuizGenerationOutputSchema,
  type BatchVocabEnrichmentItem,
  type ContextLookupResult,
  type DiarizedTranscriptSegment,
  type OcrResult,
  type PreHighlightItem,
  type QuizQuestion,
} from "./schemas";
import {
  OCR_SYSTEM_PROMPT,
  buildBatchEnrichmentPrompt,
  buildContextLookupPrompt,
  buildPreHighlightPrompt,
  buildQuizGenerationPrompt,
} from "./prompts";
import { lookupLocalDictionaryEntry } from "@/lib/dictionary/lookup";
import { escapeRegex, normalizeTerm } from "@/lib/utils";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

const FALLBACK_OPENROUTER_MODELS = [
  "google/gemini-3-flash-preview",
  "google/gemini-3.5-flash-lite",
  "google/gemini-3.5-flash",
  "openai/gpt-4o-mini",
];

const FALLBACK_GEMINI_MODELS = [
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
  "gemini-3.1-flash-lite",
];

const MAX_BATCH_SIZE = 15;

export type AiSource = "openrouter" | "gemini" | "fallback";

export function isOpenRouterConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY?.trim());
}

export function isGeminiDirectConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function isAiConfigured(): boolean {
  return isOpenRouterConfigured() || isGeminiDirectConfigured();
}

/** @deprecated Use isAiConfigured() */
export const isGeminiConfigured = isAiConfigured;

function getOpenRouterModelChain(): string[] {
  const configured = process.env.OPENROUTER_MODEL?.trim();
  const list = configured
    ? [configured, ...FALLBACK_OPENROUTER_MODELS]
    : [...FALLBACK_OPENROUTER_MODELS];
  return Array.from(new Set(list));
}

function getGeminiModelChain(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const list = configured
    ? [configured, ...FALLBACK_GEMINI_MODELS]
    : [...FALLBACK_GEMINI_MODELS];
  return Array.from(new Set(list));
}

function isRetryableProviderError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    /\b(503|429|500|502|504|404)\b/.test(msg) ||
    /UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|NOT_FOUND|rate limit/i.test(
      msg
    )
  );
}

function audioFormatFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("wav")) return "wav";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("m4a") || lower.includes("mp4")) return "m4a";
  return "mp3";
}

interface InlinePart {
  mimeType: string;
  dataBase64: string;
}

async function callOpenRouter(params: {
  model: string;
  prompt: string;
  temperature: number;
  inlineParts?: InlinePart[];
  expectObject?: boolean;
}): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  type ContentPart =
    | { type: "text"; text: string }
    | { type: "image_url"; image_url: { url: string } }
    | { type: "input_audio"; input_audio: { data: string; format: string } };

  let content: string | ContentPart[];
  if (params.inlineParts && params.inlineParts.length > 0) {
    const parts: ContentPart[] = [];
    for (const part of params.inlineParts) {
      if (part.mimeType.startsWith("image/")) {
        parts.push({
          type: "image_url",
          image_url: {
            url: `data:${part.mimeType};base64,${part.dataBase64}`,
          },
        });
      } else if (part.mimeType.startsWith("audio/")) {
        parts.push({
          type: "input_audio",
          input_audio: {
            data: part.dataBase64,
            format: audioFormatFromMime(part.mimeType),
          },
        });
      }
    }
    parts.push({ type: "text", text: params.prompt });
    content = parts;
  } else {
    content = params.prompt;
  }

  const body: Record<string, unknown> = {
    model: params.model,
    temperature: params.temperature,
    messages: [{ role: "user", content }],
  };

  if (params.expectObject) {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.AUTH_URL?.trim() || "http://localhost:3000",
      "X-Title": "IELTS ContextVocab",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`OpenRouter HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }>;
      };
    }>;
    error?: { message?: string; code?: number };
  };

  if (data.error) {
    throw new Error(
      `OpenRouter error ${data.error.code ?? ""}: ${data.error.message ?? "Unknown error"}`
    );
  }

  const msgContent = data.choices?.[0]?.message?.content;
  if (typeof msgContent === "string" && msgContent.trim()) {
    return msgContent;
  }
  if (Array.isArray(msgContent)) {
    const joined = msgContent
      .map((p) => (typeof p?.text === "string" ? p.text : ""))
      .join("")
      .trim();
    if (joined) return joined;
  }

  throw new Error("Empty response returned from OpenRouter.");
}

async function generateStructuredWithOpenRouter<TSchema extends z.ZodTypeAny>(params: {
  prompt: string;
  schema: TSchema;
  temperature?: number;
  inlineParts?: InlinePart[];
  expectObject?: boolean;
  maxRetries?: number;
}): Promise<z.infer<TSchema>> {
  const models = getOpenRouterModelChain();
  let lastErr: unknown;

  for (let idx = 0; idx < models.length; idx++) {
    const model = models[idx]!;
    try {
      return await withStructuredRetry(
        async (attempt, lastError) => {
          const repairNote =
            attempt > 1 && lastError
              ? `\n\nYour previous output failed validation (${lastError}). Return STRICT valid JSON matching the exact required schema with no markdown prose.`
              : "";

          return callOpenRouter({
            model,
            prompt: params.prompt + repairNote,
            temperature: params.temperature ?? 0.2,
            inlineParts: params.inlineParts,
            expectObject: params.expectObject,
          });
        },
        params.schema,
        params.maxRetries ?? 1,
        (err) => !isRetryableProviderError(err)
      );
    } catch (err) {
      lastErr = err;
      if (isRetryableProviderError(err) && idx < models.length - 1) {
        console.warn(
          `[openrouter] Model "${model}" unavailable; switching to fallback "${models[idx + 1]}"`
        );
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      if (isRetryableProviderError(err)) {
        throw new Error(
          "OpenRouter AI đang quá tải tạm thời hoặc hết hạn mức (429/503). Vui lòng thử lại sau vài giây."
        );
      }
      throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("OpenRouter AI request failed.");
}

async function generateStructuredWithGeminiDirect<TSchema extends z.ZodTypeAny>(params: {
  prompt: string;
  schema: TSchema;
  temperature?: number;
  inlineParts?: InlinePart[];
  maxRetries?: number;
}): Promise<z.infer<TSchema>> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  const client = new GoogleGenAI({ apiKey });
  const models = getGeminiModelChain();
  let lastErr: unknown;

  for (let idx = 0; idx < models.length; idx++) {
    const model = models[idx]!;
    try {
      return await withStructuredRetry(
        async (attempt, lastError) => {
          const repairNote =
            attempt > 1 && lastError
              ? `\n\nYour previous output failed validation (${lastError}). Return STRICT valid JSON matching the exact required schema with no markdown prose.`
              : "";

          const parts: Array<
            | { text: string }
            | { inlineData: { mimeType: string; data: string } }
          > = [];

          if (params.inlineParts) {
            for (const p of params.inlineParts) {
              parts.push({
                inlineData: { mimeType: p.mimeType, data: p.dataBase64 },
              });
            }
          }
          parts.push({ text: params.prompt + repairNote });

          const response = await client.models.generateContent({
            model,
            contents: [{ role: "user", parts }],
            config: {
              temperature: params.temperature ?? 0.2,
              responseMimeType: "application/json",
            },
          });

          const text = response.text;
          if (!text) {
            throw new Error("Empty response returned from Gemini.");
          }
          return text;
        },
        params.schema,
        params.maxRetries ?? 1,
        (err) => !isRetryableProviderError(err)
      );
    } catch (err) {
      lastErr = err;
      if (isRetryableProviderError(err) && idx < models.length - 1) {
        console.warn(
          `[gemini] Model "${model}" unavailable; switching to fallback "${models[idx + 1]}"`
        );
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      if (isRetryableProviderError(err)) {
        throw new Error(
          "AI đang quá tải tạm thời (503/429). Vui lòng thử lại sau vài giây."
        );
      }
      throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("Gemini AI request failed.");
}

async function generateStructuredWithAi<TSchema extends z.ZodTypeAny>(params: {
  prompt: string;
  schema: TSchema;
  temperature?: number;
  inlineParts?: InlinePart[];
  expectObject?: boolean;
  maxRetries?: number;
}): Promise<{ data: z.infer<TSchema>; source: "openrouter" | "gemini" }> {
  if (isOpenRouterConfigured()) {
    const data = await generateStructuredWithOpenRouter(params);
    return { data, source: "openrouter" };
  }
  if (isGeminiDirectConfigured()) {
    const data = await generateStructuredWithGeminiDirect(params);
    return { data, source: "gemini" };
  }
  throw new Error(
    "OPENROUTER_API_KEY is not configured. Add OPENROUTER_API_KEY to .env."
  );
}

/**
 * Vision OCR for printed IELTS passages (1+ images, 2-column aware).
 */
export async function extractReadingMarkdownFromImages(
  images: Array<{ buffer: Buffer; mimeType: string }>
): Promise<OcrResult> {
  if (!isAiConfigured()) {
    throw new Error(
      "OPENROUTER_API_KEY is required for Image OCR. Add OPENROUTER_API_KEY in .env to extract text from book photos."
    );
  }

  const inlineParts = images.map((img) => ({
    mimeType: img.mimeType,
    dataBase64: img.buffer.toString("base64"),
  }));

  const prompt = `${OCR_SYSTEM_PROMPT}\n\nThere are ${images.length} page image(s) in order. Combine them seamlessly into a single clean Markdown passage.`;

  const { data } = await generateStructuredWithAi({
    prompt,
    schema: OcrResultSchema,
    temperature: 0.1,
    inlineParts,
    expectObject: true,
    maxRetries: 2,
  });

  return data;
}

/**
 * Tier-2 Contextual AI lookup for single or multi-word expressions.
 */
export async function analyzeTermInContext(
  term: string,
  contextSentence: string
): Promise<{ result: ContextLookupResult; source: AiSource }> {
  if (isAiConfigured()) {
    try {
      const { data, source } = await generateStructuredWithAi({
        prompt: buildContextLookupPrompt(term, contextSentence),
        schema: ContextLookupResultSchema,
        temperature: 0.2,
        expectObject: true,
        maxRetries: 1,
      });
      return { result: data, source };
    } catch (err) {
      if (!isRetryableProviderError(err)) throw err;
      console.warn(
        `[ai] Provider temporarily busy for "${term}", using local fallback.`
      );
    }
  }

  const fallback = await buildFallbackContextLookup(term, contextSentence);
  return { result: fallback, source: "fallback" };
}

/**
 * Batch vocabulary enrichment for Lesson Completion (chunked safely <= 15 items).
 */
export async function enrichVocabBatch(
  items: Array<{ id: string; term: string; contextSentence: string }>
): Promise<{ items: BatchVocabEnrichmentItem[]; source: AiSource }> {
  if (items.length === 0) {
    return {
      items: [],
      source: isOpenRouterConfigured()
        ? "openrouter"
        : isGeminiDirectConfigured()
          ? "gemini"
          : "fallback",
    };
  }

  if (isAiConfigured()) {
    try {
      const results: BatchVocabEnrichmentItem[] = [];
      let usedSource: "openrouter" | "gemini" = "openrouter";
      for (let i = 0; i < items.length; i += MAX_BATCH_SIZE) {
        const chunk = items.slice(i, i + MAX_BATCH_SIZE);
        const { data, source } = await generateStructuredWithAi({
          prompt: buildBatchEnrichmentPrompt(chunk),
          schema: BatchVocabEnrichmentSchema,
          temperature: 0.2,
          expectObject: false,
          maxRetries: 1,
        });
        usedSource = source;
        results.push(...data);
      }
      return { items: results, source: usedSource };
    } catch (err) {
      if (!isRetryableProviderError(err)) throw err;
      console.warn("[ai] Batch enrichment busy across models, using local fallback.");
    }
  }

  const enriched: BatchVocabEnrichmentItem[] = [];
  for (const item of items) {
    const fb = await buildFallbackContextLookup(item.term, item.contextSentence);
    enriched.push({ id: item.id, ...fb });
  }
  return { items: enriched, source: "fallback" };
}

/**
 * Dynamic IELTS Quiz Generation (MCQ, New-Context CLOZE, PARAPHRASE).
 */
export async function generateDynamicQuiz(params: {
  vocabs: Array<{
    id: string;
    term: string;
    pos: string | null;
    meaningVi: string | null;
    contextSentence: string;
    synonyms: string[];
    topic: string | null;
  }>;
  types: Array<"MCQ" | "CLOZE" | "PARAPHRASE">;
  count: number;
}): Promise<{ questions: QuizQuestion[]; source: AiSource }> {
  if (isAiConfigured()) {
    try {
      const { data, source } = await generateStructuredWithAi({
        prompt: buildQuizGenerationPrompt(params),
        schema: QuizGenerationOutputSchema,
        temperature: 0.4,
        expectObject: true,
        maxRetries: 1,
      });
      return { questions: data.questions, source };
    } catch (err) {
      if (!isRetryableProviderError(err)) throw err;
      console.warn("[ai] Quiz generation busy across models, using local fallback.");
    }
  }

  return {
    questions: buildFallbackQuiz(params),
    source: "fallback",
  };
}

/**
 * Optional background IELTS pre-highlighting of 10-15 high-value academic terms.
 */
export async function extractPreHighlights(
  content: string
): Promise<PreHighlightItem[]> {
  if (!content.trim() || !isAiConfigured()) {
    return [];
  }
  try {
    const { data } = await generateStructuredWithAi({
      prompt: buildPreHighlightPrompt(content),
      schema: PreHighlightOutputSchema,
      temperature: 0.2,
      expectObject: false,
      maxRetries: 1,
    });
    return data;
  } catch {
    return [];
  }
}

/**
 * Multimodal audio transcription & speaker diarization fallback via OpenRouter/Gemini
 * when Deepgram API key is not configured.
 */
export async function transcribeAudioWithAi(
  buffer: Buffer,
  mimeType: string
): Promise<DiarizedTranscriptSegment[]> {
  if (!isAiConfigured()) {
    throw new Error(
      "OPENROUTER_API_KEY is not configured for audio transcription."
    );
  }

  const prompt = `Transcribe this IELTS listening audio accurately with speaker diarization and timestamps in seconds.
Group speech into natural speaker turns ("Speaker A", "Speaker B", etc.).
Return ONLY a valid JSON array matching:
[{ "speaker": string, "startTime": number, "endTime": number, "text": string }]`;

  const { data } = await generateStructuredWithAi({
    prompt,
    schema: DiarizedTranscriptSchema,
    temperature: 0.1,
    inlineParts: [{ mimeType, dataBase64: buffer.toString("base64") }],
    expectObject: false,
    maxRetries: 2,
  });

  return data;
}

/** @deprecated Use transcribeAudioWithAi */
export const transcribeAudioWithGemini = transcribeAudioWithAi;

// ---------------------------------------------------------------------------
// Deterministic Local Fallback Helpers (when OPENROUTER_API_KEY is not set)
// ---------------------------------------------------------------------------

async function buildFallbackContextLookup(
  term: string,
  contextSentence: string
): Promise<ContextLookupResult> {
  const cleaned = normalizeTerm(term);
  const words = cleaned.split(" ").filter(Boolean);
  const isPhrase = words.length > 1;

  const singleHit = !isPhrase ? await lookupLocalDictionaryEntry(cleaned) : null;

  if (singleHit) {
    return {
      ipa: singleHit.ipa || `/${cleaned}/`,
      pos: singleHit.pos || "n",
      meaningVi: singleHit.meaningVi,
      synonyms: inferFallbackSynonyms(cleaned),
      topic: inferTopicFromText(`${term} ${contextSentence}`),
      exampleSentence: buildFallbackExample(term, contextSentence),
    };
  }

  const partMeanings: string[] = [];
  for (const w of words.slice(0, 4)) {
    const hit = await lookupLocalDictionaryEntry(w);
    if (hit) partMeanings.push(`${w} (${hit.meaningVi.split(";")[0]?.trim()})`);
  }

  const hintSuffix = isAiConfigured()
    ? "OpenRouter AI đang quá tải tạm thời — bấm lại sau vài giây để xem phân tích AI chi tiết"
    : "thêm OPENROUTER_API_KEY trong .env để AI phân tích chi tiết";

  return {
    ipa: `/${cleaned}/`,
    pos: isPhrase ? "collocation" : "phrase",
    meaningVi:
      partMeanings.length > 0
        ? `Cụm từ theo ngữ cảnh: ${partMeanings.join(" + ")} (${hintSuffix})`
        : `Nghĩa theo ngữ cảnh của "${term}" (${hintSuffix})`,
    synonyms: inferFallbackSynonyms(cleaned),
    topic: inferTopicFromText(`${term} ${contextSentence}`),
    exampleSentence: buildFallbackExample(term, contextSentence),
  };
}

function inferTopicFromText(text: string): string {
  const lower = text.toLowerCase();
  if (/climate|carbon|emission|forest|species|ecosystem|sustain|pollut|wildlife/.test(lower)) {
    return "Environment";
  }
  if (/school|student|universit|curricul|academic|learn|teacher|pedagog/.test(lower)) {
    return "Education";
  }
  if (/digital|algorithm|artificial|automat|internet|software|device|tech|data/.test(lower)) {
    return "Technology";
  }
  if (/urban|city|transport|housing|infrastruct|commut|population/.test(lower)) {
    return "Urbanization";
  }
  if (/health|disease|medic|diet|mental|sleep|stress|patient|hospital/.test(lower)) {
    return "Health";
  }
  if (/econom|market|financ|trade|industr|invest|consum|gdp|cost/.test(lower)) {
    return "Economy";
  }
  if (/archaeolog|ancient|centur|histor|artifact|civiliz|heritage/.test(lower)) {
    return "History";
  }
  return "General Academic";
}

function inferFallbackSynonyms(normalized: string): string[] {
  const map: Record<string, string[]> = {
    mitigate: ["alleviate", "lessen", "reduce the impact of"],
    ubiquitous: ["omnipresent", "pervasive", "widespread"],
    exacerbate: ["worsen", "aggravate", "intensify"],
    sustainable: ["viable", "eco-friendly", "long-lasting"],
    significant: ["substantial", "considerable", "notable"],
    decline: ["deteriorate", "diminish", "decrease"],
    fluctuate: ["vary", "oscillate", "shift unpredictably"],
    innovative: ["groundbreaking", "novel", "pioneering"],
    implement: ["execute", "put into practice", "enact"],
    crucial: ["pivotal", "essential", "vital"],
    detrimental: ["harmful", "damaging", "adverse"],
    abundant: ["plentiful", "copious", "ample"],
    scarce: ["limited", "insufficient", "rare"],
    phenomenon: ["occurrence", "trend", "development"],
    consequence: ["ramification", "outcome", "repercussion"],
  };
  return map[normalized] ?? ["academic equivalent", "contextual paraphrase"];
}

function buildFallbackExample(term: string, contextSentence: string): string {
  const templates = [
    `Recent IELTS research underscores the importance of "${term}" in shaping long-term policy outcomes.`,
    `In modern academic discourse, experts frequently reference "${term}" when evaluating structural shifts.`,
    `Scholars have noted that "${term}" plays a decisive role across both developed and emerging economies.`,
  ];
  const candidate =
    templates.find((t) => t.toLowerCase() !== contextSentence.toLowerCase()) ??
    templates[0]!;
  return candidate;
}

function buildFallbackQuiz(params: {
  vocabs: Array<{
    id: string;
    term: string;
    pos: string | null;
    meaningVi: string | null;
    contextSentence: string;
    synonyms: string[];
    topic: string | null;
  }>;
  types: Array<"MCQ" | "CLOZE" | "PARAPHRASE">;
  count: number;
}): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const vocabs = params.vocabs;
  if (vocabs.length === 0) return [];

  const genericDistractorMeanings = [
    "tăng tốc độ sản xuất công nghiệp hàng loạt",
    "duy trì trạng thái ổn định không thay đổi",
    "giảm thiểu chi phí vận hành trong ngắn hạn",
    "mở rộng quy mô giao thương xuyên biên giới",
    "thay thế hoàn toàn phương pháp truyền thống",
  ];

  const genericDistractorTerms = [
    "unprecedented",
    "fluctuate",
    "mitigate",
    "ubiquitous",
    "deteriorate",
    "substantial",
  ];

  let qIndex = 0;
  let typeIdx = 0;

  while (questions.length < params.count) {
    const qType = params.types[typeIdx % params.types.length]!;
    typeIdx++;

    if (qType === "PARAPHRASE" && vocabs.length >= 2) {
      const slice = vocabs.slice(0, Math.min(5, vocabs.length));
      questions.push({
        id: `q-${++qIndex}`,
        type: "PARAPHRASE",
        prompt:
          "Match each target IELTS term with its closest academic paraphrase or meaning.",
        pairs: slice.map((v) => ({
          vocabId: v.id,
          term: v.term,
          paraphrase:
            v.synonyms[0] ?? v.meaningVi ?? `contextual equivalent of ${v.term}`,
        })),
        explanation:
          "Recognizing academic paraphrases is essential for IELTS Reading True/False/Not Given and Matching Headings tasks.",
      });
      if (params.types.length === 1) break;
      continue;
    }

    const item = vocabs[qIndex % vocabs.length]!;

    if (qType === "CLOZE") {
      const baseTemplates = [
        `Policymakers emphasized that understanding _____ is critical to addressing contemporary global challenges.`,
        `According to recent longitudinal studies, _____ has become an increasingly prominent factor in academic debate.`,
        `Experts argue that ignoring _____ could lead to severe unintended consequences over the next decade.`,
      ];
      let sentenceWithBlank = baseTemplates[qIndex % baseTemplates.length]!;
      if (
        sentenceWithBlank.replace("_____", item.term).toLowerCase() ===
        item.contextSentence.toLowerCase()
      ) {
        sentenceWithBlank = `In contemporary IELTS topics on ${item.topic || "society"}, researchers frequently examine _____.`;
      }

      const distractors = vocabs
        .filter((v) => v.id !== item.id)
        .map((v) => v.term);
      for (const fallbackTerm of genericDistractorTerms) {
        if (
          distractors.length < 3 &&
          fallbackTerm.toLowerCase() !== item.term.toLowerCase() &&
          !distractors.includes(fallbackTerm)
        ) {
          distractors.push(fallbackTerm);
        }
      }
      const options = shuffleDeterministic(
        [item.term, ...distractors.slice(0, 3)],
        qIndex + 1
      );

      questions.push({
        id: `q-${++qIndex}`,
        type: "CLOZE",
        vocabId: item.id,
        term: item.term,
        sentenceWithBlank,
        hint: `${item.pos || "term"} — ${item.meaningVi || "contextual IELTS term"}`,
        options,
        correctAnswer: item.term,
        explanation: `"${item.term}" (${item.pos || "term"}): ${item.meaningVi || "matches the academic context"}.`,
      });
    } else {
      const correctMeaning =
        item.meaningVi?.trim() || `Nghĩa theo ngữ cảnh của ${item.term}`;
      const distractors = vocabs
        .filter(
          (v) =>
            v.id !== item.id && v.meaningVi && v.meaningVi !== correctMeaning
        )
        .map((v) => v.meaningVi!);
      for (const d of genericDistractorMeanings) {
        if (
          distractors.length < 3 &&
          d !== correctMeaning &&
          !distractors.includes(d)
        ) {
          distractors.push(d);
        }
      }
      const options = shuffleDeterministic(
        [correctMeaning, ...distractors.slice(0, 3)],
        qIndex + 3
      );

      const highlightedSentence = item.contextSentence.replace(
        new RegExp(`(${escapeRegex(item.term)})`, "i"),
        "**$1**"
      );

      questions.push({
        id: `q-${++qIndex}`,
        type: "MCQ",
        vocabId: item.id,
        term: item.term,
        prompt: `What is the closest Vietnamese meaning of "${item.term}" in this sentence?\n"${highlightedSentence}"`,
        options,
        correctAnswer: correctMeaning,
        explanation: `In context, "${item.term}" means "${correctMeaning}". Synonyms: ${item.synonyms.join(", ") || "N/A"}.`,
      });
    }
  }

  return questions;
}

function shuffleDeterministic<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed * 31 + i * 17) % (i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}
