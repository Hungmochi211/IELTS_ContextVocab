import { MasteryLevel, SkillType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { calculateSm2, type SrsRating } from "@/lib/srs/sm2";
import { ServiceError } from "@/services/lesson.service";
import { normalizeTerm } from "@/lib/utils";

export async function listUserDecks(userId: string) {
  return prisma.deck.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { vocabs: true } },
    },
  });
}

export async function createUserDeck(
  userId: string,
  input: { name: string; description?: string }
) {
  return prisma.deck.create({
    data: {
      userId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
    },
    include: {
      _count: { select: { vocabs: true } },
    },
  });
}

export async function updateUserDeck(
  userId: string,
  deckId: string,
  input: { name?: string; description?: string | null }
) {
  const deck = await prisma.deck.findUnique({
    where: { id: deckId },
    select: { id: true, userId: true },
  });
  if (!deck) throw new ServiceError("Deck not found.", 404);
  if (deck.userId !== userId) throw new ServiceError("Forbidden.", 403);

  return prisma.deck.update({
    where: { id: deckId },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
    },
    include: {
      _count: { select: { vocabs: true } },
    },
  });
}

export async function deleteUserDeck(userId: string, deckId: string) {
  const deck = await prisma.deck.findUnique({
    where: { id: deckId },
    select: { id: true, userId: true },
  });
  if (!deck) throw new ServiceError("Deck not found.", 404);
  if (deck.userId !== userId) throw new ServiceError("Forbidden.", 403);
  await prisma.deck.delete({ where: { id: deckId } });
}

export interface VocabFilterParams {
  deckId?: string;
  lessonId?: string;
  topic?: string;
  skill?: SkillType;
  mastery?: MasteryLevel;
  q?: string;
}

export async function listFilteredVocabs(
  userId: string,
  filters: VocabFilterParams
) {
  const q = filters.q?.trim();
  return prisma.vocabEntry.findMany({
    where: {
      userId,
      ...(filters.deckId === "UNASSIGNED"
        ? { deckId: null }
        : filters.deckId
          ? { deckId: filters.deckId }
          : {}),
      ...(filters.lessonId ? { lessonId: filters.lessonId } : {}),
      ...(filters.topic
        ? { topic: { equals: filters.topic, mode: "insensitive" } }
        : {}),
      ...(filters.mastery ? { mastery: filters.mastery } : {}),
      ...(filters.skill
        ? { lesson: { is: { skill: filters.skill } } }
        : {}),
      ...(q
        ? {
            OR: [
              { term: { contains: q, mode: "insensitive" } },
              { meaningVi: { contains: q, mode: "insensitive" } },
              { contextSentence: { contains: q, mode: "insensitive" } },
              { topic: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      deck: { select: { id: true, name: true } },
      lesson: { select: { id: true, title: true, skill: true } },
    },
  });
}

export async function updateOwnedVocab(
  userId: string,
  vocabId: string,
  input: {
    term?: string;
    ipa?: string | null;
    pos?: string | null;
    meaningVi?: string | null;
    contextSentence?: string;
    synonyms?: string[];
    topic?: string | null;
    exampleSentence?: string | null;
    deckId?: string | null;
    mastery?: MasteryLevel;
  }
) {
  const existing = await prisma.vocabEntry.findUnique({
    where: { id: vocabId },
    select: { id: true, userId: true },
  });
  if (!existing) throw new ServiceError("Vocabulary item not found.", 404);
  if (existing.userId !== userId) throw new ServiceError("Forbidden.", 403);

  if (input.deckId) {
    const deck = await prisma.deck.findUnique({
      where: { id: input.deckId },
      select: { userId: true },
    });
    if (!deck || deck.userId !== userId) {
      throw new ServiceError("Target deck not found or forbidden.", 403);
    }
  }

  return prisma.vocabEntry.update({
    where: { id: vocabId },
    data: {
      ...(input.term !== undefined
        ? {
            term: input.term.trim(),
            normalizedTerm:
              normalizeTerm(input.term) || input.term.trim().toLowerCase(),
          }
        : {}),
      ...(input.ipa !== undefined ? { ipa: input.ipa } : {}),
      ...(input.pos !== undefined ? { pos: input.pos } : {}),
      ...(input.meaningVi !== undefined ? { meaningVi: input.meaningVi } : {}),
      ...(input.contextSentence !== undefined
        ? { contextSentence: input.contextSentence.trim() }
        : {}),
      ...(input.synonyms !== undefined ? { synonyms: input.synonyms } : {}),
      ...(input.topic !== undefined ? { topic: input.topic } : {}),
      ...(input.exampleSentence !== undefined
        ? { exampleSentence: input.exampleSentence }
        : {}),
      ...(input.deckId !== undefined ? { deckId: input.deckId } : {}),
      ...(input.mastery !== undefined ? { mastery: input.mastery } : {}),
    },
    include: {
      deck: { select: { id: true, name: true } },
      lesson: { select: { id: true, title: true, skill: true } },
    },
  });
}

export async function deleteOwnedVocab(userId: string, vocabId: string) {
  const existing = await prisma.vocabEntry.findUnique({
    where: { id: vocabId },
    select: { id: true, userId: true },
  });
  if (!existing) throw new ServiceError("Vocabulary item not found.", 404);
  if (existing.userId !== userId) throw new ServiceError("Forbidden.", 403);
  await prisma.vocabEntry.delete({ where: { id: vocabId } });
}

export async function bulkAssignVocabsToDeck(
  userId: string,
  vocabIds: string[],
  deckId: string | null
) {
  if (deckId) {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true },
    });
    if (!deck || deck.userId !== userId) {
      throw new ServiceError("Deck not found or forbidden.", 403);
    }
  }

  const res = await prisma.vocabEntry.updateMany({
    where: {
      userId,
      id: { in: vocabIds },
    },
    data: { deckId },
  });

  return res.count;
}

export async function bulkDeleteVocabs(userId: string, vocabIds: string[]) {
  const res = await prisma.vocabEntry.deleteMany({
    where: {
      userId,
      id: { in: vocabIds },
    },
  });
  return res.count;
}

export async function getDueSrsCards(userId: string, deckId?: string) {
  const now = new Date();
  return prisma.vocabEntry.findMany({
    where: {
      userId,
      nextReviewAt: { lte: now },
      ...(deckId ? { deckId } : {}),
    },
    orderBy: [{ nextReviewAt: "asc" }, { createdAt: "asc" }],
    include: {
      deck: { select: { id: true, name: true } },
      lesson: { select: { id: true, title: true, skill: true } },
    },
    take: 50,
  });
}

export async function submitSrsReview(
  userId: string,
  vocabId: string,
  rating: SrsRating
) {
  const card = await prisma.vocabEntry.findUnique({
    where: { id: vocabId },
  });
  if (!card) throw new ServiceError("Vocabulary card not found.", 404);
  if (card.userId !== userId) throw new ServiceError("Forbidden.", 403);

  const next = calculateSm2(
    {
      easeFactor: card.easeFactor,
      intervalDays: card.intervalDays,
      repetitions: card.repetitions,
    },
    rating
  );

  const updated = await prisma.vocabEntry.update({
    where: { id: vocabId },
    data: {
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      repetitions: next.repetitions,
      nextReviewAt: next.nextReviewAt,
      mastery: next.mastery,
    },
  });

  return { card: updated, schedule: next };
}
