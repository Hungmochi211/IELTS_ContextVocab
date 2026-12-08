import { prisma } from "@/lib/db/prisma";
import { cacheGet, cacheSet } from "@/lib/cache/redis";
import { SEED_DICTIONARY_MAP } from "./seed-data";

export interface QuickLookupResult {
  word: string;
  matchedLemma: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string;
  source: "cache" | "db" | "seed";
}

/**
 * Generates morphological base-form candidates for a single English word so
 * inflected forms (e.g., "mitigating", "exacerbated", "emissions", "dramatically")
 * resolve instantaneously in Tier-1 without ever calling an LLM.
 */
export function buildMorphologicalCandidates(rawWord: string): string[] {
  const clean = rawWord
    .trim()
    .toLowerCase()
    .replace(/^[^a-z]+|[^a-z]+$/g, "");
  if (!clean) return [];

  const candidates = new Set<string>([clean]);

  if (clean.endsWith("ies") && clean.length > 4) {
    candidates.add(clean.slice(0, -3) + "y");
  }
  if (clean.endsWith("es") && clean.length > 3) {
    candidates.add(clean.slice(0, -2));
    candidates.add(clean.slice(0, -1));
  }
  if (clean.endsWith("s") && clean.length > 3 && !clean.endsWith("ss")) {
    candidates.add(clean.slice(0, -1));
  }
  if (clean.endsWith("ied") && clean.length > 4) {
    candidates.add(clean.slice(0, -3) + "y");
  }
  if (clean.endsWith("ed") && clean.length > 4) {
    const stem = clean.slice(0, -2);
    candidates.add(stem);
    candidates.add(stem + "e");
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.add(stem.slice(0, -1));
    }
  }
  if (clean.endsWith("ing") && clean.length > 5) {
    const stem = clean.slice(0, -3);
    candidates.add(stem);
    candidates.add(stem + "e");
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.add(stem.slice(0, -1));
    }
  }
  if (clean.endsWith("ly") && clean.length > 4) {
    candidates.add(clean.slice(0, -2));
    if (clean.endsWith("ily")) {
      candidates.add(clean.slice(0, -3) + "y");
    }
  }
  if (clean.endsWith("er") && clean.length > 4) {
    candidates.add(clean.slice(0, -2));
    candidates.add(clean.slice(0, -1));
  }
  if (clean.endsWith("est") && clean.length > 5) {
    candidates.add(clean.slice(0, -3));
    candidates.add(clean.slice(0, -2));
  }

  return Array.from(candidates);
}

/**
 * Tier-1 Single-Word Quick Lookup (<50ms):
 * Checks memory/Redis -> PostgreSQL DictionaryCache -> static seed map.
 * NEVER calls an LLM (per constitution.md Rule 2.3).
 */
export async function lookupLocalDictionaryEntry(
  rawWord: string
): Promise<QuickLookupResult | null> {
  const candidates = buildMorphologicalCandidates(rawWord);
  if (candidates.length === 0) return null;

  const primary = candidates[0]!;
  const cacheKey = `dict:v1:${primary}`;

  const cached = await cacheGet<QuickLookupResult>(cacheKey);
  if (cached) {
    return { ...cached, source: "cache" };
  }

  // 1. Check PostgreSQL DictionaryCache for all morphological candidates in one query
  try {
    const rows = await prisma.dictionaryCache.findMany({
      where: { word: { in: candidates } },
    });
    if (rows.length > 0) {
      const best =
        candidates
          .map((c) => rows.find((r) => r.word === c))
          .find((r) => r !== undefined) ?? rows[0]!;

      const res: QuickLookupResult = {
        word: primary,
        matchedLemma: best.word,
        ipa: best.ipa,
        pos: best.pos,
        meaningVi: best.meaningVi,
        source: "db",
      };
      await cacheSet(cacheKey, res, 3600);
      return res;
    }
  } catch {
    // Fall back to static in-memory seed map if DB is temporarily unavailable
  }

  // 2. Fallback to in-memory seed dictionary map
  for (const c of candidates) {
    const hit = SEED_DICTIONARY_MAP.get(c);
    if (hit) {
      const res: QuickLookupResult = {
        word: primary,
        matchedLemma: hit.word,
        ipa: hit.ipa,
        pos: hit.pos,
        meaningVi: hit.meaningVi,
        source: "seed",
      };
      await cacheSet(cacheKey, res, 3600);
      return res;
    }
  }

  return null;
}
