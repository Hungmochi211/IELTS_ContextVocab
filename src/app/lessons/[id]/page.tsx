import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/layout/app-shell";
import { LessonWorkspace } from "@/components/workspace/lesson-workspace";
import type {
  DeckSummary,
  LessonDetail,
  PreHighlightEntry,
} from "@/components/workspace/types";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const { id } = await params;

  const [lesson, decks, dueCount] = await Promise.all([
    prisma.lesson.findUnique({
      where: { id },
      include: {
        segments: { orderBy: { orderIdx: "asc" } },
        vocabs: {
          orderBy: { createdAt: "asc" },
          include: { deck: { select: { id: true, name: true } } },
        },
      },
    }),
    prisma.deck.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { vocabs: true } } },
    }),
    prisma.vocabEntry.count({
      where: { userId, nextReviewAt: { lte: new Date() } },
    }),
  ]);

  if (!lesson || lesson.userId !== userId) {
    notFound();
  }

  const serializedLesson: LessonDetail = {
    id: lesson.id,
    title: lesson.title,
    skill: lesson.skill,
    topic: lesson.topic,
    status: lesson.status,
    rawContent: lesson.rawContent,
    audioUrl: lesson.audioUrl,
    imageUrls: lesson.imageUrls,
    durationSec: lesson.durationSec,
    errorMessage: lesson.errorMessage,
    preHighlights: Array.isArray(lesson.preHighlights)
      ? (lesson.preHighlights as unknown as PreHighlightEntry[])
      : null,
    completedAt: lesson.completedAt ? lesson.completedAt.toISOString() : null,
    createdAt: lesson.createdAt.toISOString(),
    segments: lesson.segments,
    vocabs: lesson.vocabs.map((v) => ({
      id: v.id,
      lessonId: v.lessonId,
      deckId: v.deckId,
      term: v.term,
      normalizedTerm: v.normalizedTerm,
      ipa: v.ipa,
      pos: v.pos,
      meaningVi: v.meaningVi,
      contextSentence: v.contextSentence,
      synonyms: v.synonyms,
      topic: v.topic,
      exampleSentence: v.exampleSentence,
      isEnriched: v.isEnriched,
      mastery: v.mastery,
      easeFactor: v.easeFactor,
      intervalDays: v.intervalDays,
      repetitions: v.repetitions,
      nextReviewAt: v.nextReviewAt.toISOString(),
      deck: v.deck,
    })),
  };

  const serializedDecks: DeckSummary[] = decks.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    _count: d._count,
  }));

  return (
    <AppShell dueCount={dueCount}>
      <LessonWorkspace
        initialLesson={serializedLesson}
        initialDecks={serializedDecks}
      />
    </AppShell>
  );
}
