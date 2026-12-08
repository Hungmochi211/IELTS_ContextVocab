import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDueSrsCards } from "@/services/vault.service";
import { previewSm2Intervals } from "@/lib/srs/sm2";
import { AppShell } from "@/components/layout/app-shell";
import { SrsReviewQueue } from "@/components/review/srs-review-queue";

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ deckId?: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const { deckId } = await searchParams;
  const dueCards = await getDueSrsCards(userId, deckId);

  const cards = dueCards.map((card) => ({
    id: card.id,
    term: card.term,
    ipa: card.ipa,
    pos: card.pos,
    meaningVi: card.meaningVi,
    contextSentence: card.contextSentence,
    synonyms: card.synonyms,
    topic: card.topic,
    exampleSentence: card.exampleSentence,
    mastery: card.mastery,
    easeFactor: card.easeFactor,
    intervalDays: card.intervalDays,
    repetitions: card.repetitions,
    deck: card.deck,
    lesson: card.lesson,
    intervalPreview: previewSm2Intervals({
      easeFactor: card.easeFactor,
      intervalDays: card.intervalDays,
      repetitions: card.repetitions,
    }),
  }));

  return (
    <AppShell dueCount={cards.length}>
      <SrsReviewQueue initialCards={cards} />
    </AppShell>
  );
}
