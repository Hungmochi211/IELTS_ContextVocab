import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/layout/app-shell";
import { VocabVault } from "@/components/vault/vocab-vault";

export default async function VaultPage({
  searchParams,
}: {
  searchParams: Promise<{ deckId?: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const { deckId } = await searchParams;

  const [decks, vocabs, dueCount] = await Promise.all([
    prisma.deck.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { vocabs: true } } },
    }),
    prisma.vocabEntry.findMany({
      where: {
        userId,
        ...(deckId ? { deckId } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        deck: { select: { id: true, name: true } },
        lesson: { select: { id: true, title: true, skill: true } },
      },
    }),
    prisma.vocabEntry.count({
      where: { userId, nextReviewAt: { lte: new Date() } },
    }),
  ]);

  const serializedVocabs = vocabs.map((v) => ({
    id: v.id,
    term: v.term,
    ipa: v.ipa,
    pos: v.pos,
    meaningVi: v.meaningVi,
    contextSentence: v.contextSentence,
    synonyms: v.synonyms,
    topic: v.topic,
    exampleSentence: v.exampleSentence,
    mastery: v.mastery,
    deckId: v.deckId,
    lessonId: v.lessonId,
    nextReviewAt: v.nextReviewAt.toISOString(),
    deck: v.deck,
    lesson: v.lesson,
  }));

  return (
    <AppShell dueCount={dueCount}>
      <VocabVault
        initialDecks={decks}
        initialVocabs={serializedVocabs}
        initialDeckId={deckId}
        dueCount={dueCount}
      />
    </AppShell>
  );
}
