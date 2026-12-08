import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  enrichVocabBatch,
  extractPreHighlights,
  isAiConfigured,
} from "@/lib/ai/gemini";
import { processListeningAudio } from "@/lib/ai/audio";
import { contextualLookup } from "@/services/lookup.service";
import { normalizeTerm } from "@/lib/utils";

export class ServiceError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
  }
}

/**
 * Triggers optional non-blocking background IELTS collocation pre-highlighting (T5.1).
 * Pre-caches contextual meanings into ContextLookupCache and Lesson.preHighlights.
 */
export function schedulePreHighlightEnrichment(
  lessonId: string,
  content: string
): void {
  if (!isAiConfigured() || !content.trim()) return;

  void (async () => {
    try {
      const highlights = await extractPreHighlights(content);
      if (highlights.length === 0) return;

      await prisma.lesson.update({
        where: { id: lessonId },
        data: {
          preHighlights: highlights as unknown as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      console.warn(`[pre-highlight] Failed for lesson ${lessonId}:`, err);
    }
  })();
}

export async function createReadingTextLesson(
  userId: string,
  input: {
    title: string;
    content: string;
    topic?: string;
    imageUrls?: string[];
    enablePreHighlight?: boolean;
  }
) {
  const normalizedContent = input.content
    .replace(/\r\n/g, "\n")
    .trim();

  const lesson = await prisma.lesson.create({
    data: {
      userId,
      title: input.title.trim(),
      skill: "READING",
      topic: input.topic?.trim() || null,
      status: "READY",
      rawContent: normalizedContent,
      imageUrls: input.imageUrls ?? [],
    },
  });

  if (input.enablePreHighlight !== false) {
    schedulePreHighlightEnrichment(lesson.id, normalizedContent);
  }

  return lesson;
}

export async function createListeningLessonAsync(
  userId: string,
  input: {
    title: string;
    topic?: string;
    audioUrl: string;
    audioBuffer: Buffer;
    mimeType: string;
    userTranscript?: string;
  }
) {
  const lesson = await prisma.lesson.create({
    data: {
      userId,
      title: input.title.trim(),
      skill: "LISTENING",
      topic: input.topic?.trim() || null,
      status: "PROCESSING",
      audioUrl: input.audioUrl,
      rawContent: input.userTranscript?.trim() || null,
      imageUrls: [],
    },
  });

  // Run ASR / speaker diarization / forced alignment asynchronously so HTTP returns immediately
  void (async () => {
    try {
      const processed = await processListeningAudio({
        buffer: input.audioBuffer,
        mimeType: input.mimeType,
        userTranscript: input.userTranscript,
      });

      await prisma.$transaction(async (tx) => {
        await tx.transcriptSegment.deleteMany({
          where: { lessonId: lesson.id },
        });

        await tx.transcriptSegment.createMany({
          data: processed.segments.map((seg, idx) => ({
            lessonId: lesson.id,
            orderIdx: idx,
            speaker: seg.speaker,
            startTime: seg.startTime,
            endTime: seg.endTime,
            text: seg.text,
          })),
        });

        await tx.lesson.update({
          where: { id: lesson.id },
          data: {
            status: "READY",
            durationSec: processed.durationSec,
            rawContent: processed.rawTranscript,
            errorMessage: null,
          },
        });
      });

      schedulePreHighlightEnrichment(lesson.id, processed.rawTranscript);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Audio processing failed.";
      console.error(`[listening-pipeline] Lesson ${lesson.id} failed:`, err);
      await prisma.lesson.update({
        where: { id: lesson.id },
        data: {
          status: "FAILED",
          errorMessage: message,
        },
      });
    }
  })();

  return lesson;
}

export async function getOwnedLesson(userId: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      segments: {
        orderBy: { orderIdx: "asc" },
      },
      vocabs: {
        orderBy: { createdAt: "asc" },
        include: {
          deck: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  if (!lesson) {
    throw new ServiceError("Lesson not found.", 404);
  }
  if (lesson.userId !== userId) {
    throw new ServiceError("Forbidden: you do not own this lesson.", 403);
  }
  return lesson;
}

export async function listUserLessons(userId: string) {
  return prisma.lesson.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { vocabs: true, segments: true },
      },
    },
  });
}

export async function deleteOwnedLesson(userId: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, userId: true },
  });
  if (!lesson) throw new ServiceError("Lesson not found.", 404);
  if (lesson.userId !== userId) throw new ServiceError("Forbidden.", 403);
  await prisma.lesson.delete({ where: { id: lessonId } });
}

export async function updateOwnedSegments(
  userId: string,
  lessonId: string,
  payload: {
    segments?: Array<{ id: string; speaker?: string; text?: string }>;
    renameSpeaker?: { from: string; to: string };
  }
) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, userId: true },
  });
  if (!lesson) throw new ServiceError("Lesson not found.", 404);
  if (lesson.userId !== userId) throw new ServiceError("Forbidden.", 403);

  await prisma.$transaction(async (tx) => {
    if (payload.renameSpeaker) {
      await tx.transcriptSegment.updateMany({
        where: {
          lessonId,
          speaker: payload.renameSpeaker.from,
        },
        data: {
          speaker: payload.renameSpeaker.to.trim(),
        },
      });
    }

    if (payload.segments && payload.segments.length > 0) {
      for (const seg of payload.segments) {
        await tx.transcriptSegment.updateMany({
          where: { id: seg.id, lessonId },
          data: {
            ...(seg.speaker !== undefined ? { speaker: seg.speaker.trim() } : {}),
            ...(seg.text !== undefined ? { text: seg.text.trim() } : {}),
          },
        });
      }
    }
  });

  return prisma.transcriptSegment.findMany({
    where: { lessonId },
    orderBy: { orderIdx: "asc" },
  });
}

export async function saveOrPinLessonVocab(
  userId: string,
  lessonId: string,
  input: {
    term: string;
    contextSentence: string;
    mode: "STUDY" | "TEST";
    deckId?: string | null;
    ipa?: string | null;
    pos?: string | null;
    meaningVi?: string | null;
    synonyms?: string[];
    topic?: string | null;
    exampleSentence?: string | null;
    isEnriched?: boolean;
  }
) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, userId: true, topic: true },
  });
  if (!lesson) throw new ServiceError("Lesson not found.", 404);
  if (lesson.userId !== userId) throw new ServiceError("Forbidden.", 403);

  if (input.deckId) {
    const deck = await prisma.deck.findUnique({
      where: { id: input.deckId },
      select: { userId: true },
    });
    if (!deck || deck.userId !== userId) {
      throw new ServiceError("Deck not found or forbidden.", 403);
    }
  }

  const term = input.term.trim();
  const normalized = normalizeTerm(term) || term.toLowerCase();
  const contextSentence = input.contextSentence.trim();

  // Deduplicate exact same (term, contextSentence) within the same lesson;
  // allow saving the same term with a DIFFERENT context sentence (per spec.md Section 3).
  const existingSameContext = await prisma.vocabEntry.findFirst({
    where: {
      userId,
      lessonId,
      normalizedTerm: normalized,
      contextSentence,
    },
  });

  const isEnriched =
    input.mode === "TEST"
      ? false
      : Boolean(input.isEnriched ?? Boolean(input.meaningVi));

  if (existingSameContext) {
    if (isEnriched && !existingSameContext.isEnriched) {
      return prisma.vocabEntry.update({
        where: { id: existingSameContext.id },
        data: {
          ipa: input.ipa ?? existingSameContext.ipa,
          pos: input.pos ?? existingSameContext.pos,
          meaningVi: input.meaningVi ?? existingSameContext.meaningVi,
          synonyms: input.synonyms ?? existingSameContext.synonyms,
          topic: input.topic ?? lesson.topic ?? existingSameContext.topic,
          exampleSentence:
            input.exampleSentence ?? existingSameContext.exampleSentence,
          isEnriched: true,
        },
      });
    }
    return existingSameContext;
  }

  return prisma.vocabEntry.create({
    data: {
      userId,
      lessonId,
      deckId: input.deckId ?? null,
      term,
      normalizedTerm: normalized,
      contextSentence,
      ipa: input.mode === "TEST" ? null : (input.ipa ?? null),
      pos: input.mode === "TEST" ? null : (input.pos ?? null),
      meaningVi: input.mode === "TEST" ? null : (input.meaningVi ?? null),
      synonyms: input.mode === "TEST" ? [] : (input.synonyms ?? []),
      topic:
        input.mode === "TEST"
          ? lesson.topic ?? null
          : (input.topic ?? lesson.topic ?? null),
      exampleSentence:
        input.mode === "TEST" ? null : (input.exampleSentence ?? null),
      isEnriched,
    },
  });
}

export async function completeLessonAndEnrich(
  userId: string,
  lessonId: string
) {
  const lesson = await getOwnedLesson(userId, lessonId);

  const pendingItems = lesson.vocabs.filter((v) => !v.isEnriched);

  let aiSource: "openrouter" | "gemini" | "fallback" | "cached" = "cached";

  if (pendingItems.length > 0) {
    // First check Tier-2 cache individually or batch directly
    if (pendingItems.length === 1) {
      const single = pendingItems[0]!;
      const looked = await contextualLookup({
        term: single.term,
        contextSentence: single.contextSentence,
      });
      aiSource =
        looked.source === "openrouter" || looked.source === "gemini"
          ? looked.source
          : looked.cached
            ? "cached"
            : "fallback";
      await prisma.vocabEntry.update({
        where: { id: single.id },
        data: {
          ipa: looked.ipa,
          pos: looked.pos,
          meaningVi: looked.meaningVi,
          synonyms: looked.synonyms,
          topic: looked.topic || lesson.topic || "General Academic",
          exampleSentence: looked.exampleSentence,
          isEnriched: true,
        },
      });
    } else {
      const batchRes = await enrichVocabBatch(
        pendingItems.map((v) => ({
          id: v.id,
          term: v.term,
          contextSentence: v.contextSentence,
        }))
      );
      aiSource = batchRes.source;

      const enrichedMap = new Map(batchRes.items.map((item) => [item.id, item]));

      await prisma.$transaction(
        pendingItems.map((entry) => {
          const hit = enrichedMap.get(entry.id);
          return prisma.vocabEntry.update({
            where: { id: entry.id },
            data: {
              ipa: hit?.ipa ?? entry.ipa ?? `/${entry.normalizedTerm}/`,
              pos: hit?.pos ?? entry.pos ?? "phrase",
              meaningVi:
                hit?.meaningVi ??
                entry.meaningVi ??
                `Nghĩa theo ngữ cảnh của "${entry.term}"`,
              synonyms: hit?.synonyms ?? entry.synonyms,
              topic:
                hit?.topic ?? entry.topic ?? lesson.topic ?? "General Academic",
              exampleSentence:
                hit?.exampleSentence ?? entry.exampleSentence ?? null,
              isEnriched: true,
            },
          });
        })
      );
    }
  }

  const updatedLesson = await prisma.lesson.update({
    where: { id: lessonId },
    data: {
      completedAt: new Date(),
    },
    include: {
      vocabs: {
        orderBy: { createdAt: "asc" },
        include: {
          deck: { select: { id: true, name: true } },
        },
      },
    },
  });

  return {
    lesson: updatedLesson,
    enrichedCount: pendingItems.length,
    source: aiSource,
  };
}
