import crypto from "crypto";
import { prisma } from "@/lib/db/prisma";
import { cacheGet, cacheSet } from "@/lib/cache/redis";
import {
  lookupLocalDictionaryEntry,
  type QuickLookupResult,
} from "@/lib/dictionary/lookup";
import { analyzeTermInContext } from "@/lib/ai/gemini";
import type { ContextLookupResult } from "@/lib/ai/schemas";
import { normalizeTerm } from "@/lib/utils";

export async function quickSingleWordLookup(
  word: string
): Promise<QuickLookupResult | null> {
  return lookupLocalDictionaryEntry(word);
}

export interface ContextualLookupOutput extends ContextLookupResult {
  term: string;
  normalizedTerm: string;
  cached: boolean;
  source: "cache" | "db-cache" | "openrouter" | "gemini" | "fallback";
}

function buildContextCacheKey(
  normalizedTerm: string,
  contextSentence: string
): string {
  const normalizedContext = contextSentence
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  return crypto
    .createHash("sha256")
    .update(`${normalizedTerm}::${normalizedContext}`)
    .digest("hex");
}

/**
 * Tier-2 Contextual Lookup:
 * Resolves meaning strictly in context via Gemini, cached by SHA-256 hash of
 * (normalizedTerm, contextSentence) across Redis/memory and PostgreSQL.
 */
export async function contextualLookup(params: {
  term: string;
  contextSentence: string;
}): Promise<ContextualLookupOutput> {
  const cleanTerm = params.term.trim();
  const normalized = normalizeTerm(cleanTerm) || cleanTerm.toLowerCase();
  const contextSentence = params.contextSentence.trim();
  const cacheKey = buildContextCacheKey(normalized, contextSentence);
  const redisKey = `ctx:v1:${cacheKey}`;

  // 1. Check Redis / in-memory cache
  const memHit = await cacheGet<ContextLookupResult>(redisKey);
  if (memHit) {
    return {
      ...memHit,
      term: cleanTerm,
      normalizedTerm: normalized,
      cached: true,
      source: "cache",
    };
  }

  // 2. Check PostgreSQL ContextLookupCache
  const dbHit = await prisma.contextLookupCache.findUnique({
    where: { cacheKey },
  });
  if (dbHit) {
    const result: ContextLookupResult = {
      ipa: dbHit.ipa ?? `/${normalized}/`,
      pos: dbHit.pos ?? "phrase",
      meaningVi: dbHit.meaningVi,
      synonyms: dbHit.synonyms,
      topic: dbHit.topic ?? "General Academic",
      exampleSentence: dbHit.exampleSentence ?? contextSentence,
    };
    await cacheSet(redisKey, result, 86400);
    return {
      ...result,
      term: cleanTerm,
      normalizedTerm: normalized,
      cached: true,
      source: "db-cache",
    };
  }

  // 3. Call LLM (OpenRouter primary, Gemini direct optional, deterministic fallback if unset)
  const { result, source } = await analyzeTermInContext(
    cleanTerm,
    contextSentence
  );

  // Only persist live LLM results to permanent DB cache (don't pollute DB cache with fallback placeholders)
  if (source === "openrouter" || source === "gemini") {
    await prisma.contextLookupCache.upsert({
      where: { cacheKey },
      create: {
        cacheKey,
        normalizedTerm: normalized,
        ipa: result.ipa,
        pos: result.pos,
        meaningVi: result.meaningVi,
        synonyms: result.synonyms,
        topic: result.topic,
        exampleSentence: result.exampleSentence,
      },
      update: {
        ipa: result.ipa,
        pos: result.pos,
        meaningVi: result.meaningVi,
        synonyms: result.synonyms,
        topic: result.topic,
        exampleSentence: result.exampleSentence,
      },
    });
    await cacheSet(redisKey, result, 86400);
  }

  return {
    ...result,
    term: cleanTerm,
    normalizedTerm: normalized,
    cached: false,
    source,
  };
}
