import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/layout/app-shell";
import { PracticeRunner } from "@/components/practice/practice-runner";
import { QuizQuestionSchema } from "@/lib/ai/schemas";

export default async function PracticeSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const { sessionId } = await params;

  const [quizSession, dueCount] = await Promise.all([
    prisma.quizSession.findUnique({ where: { id: sessionId } }),
    prisma.vocabEntry.count({
      where: { userId, nextReviewAt: { lte: new Date() } },
    }),
  ]);

  if (!quizSession || quizSession.userId !== userId) {
    notFound();
  }

  const parsedQuestions = z
    .array(QuizQuestionSchema)
    .safeParse(quizSession.questions);
  const questions = parsedQuestions.success ? parsedQuestions.data : [];

  const savedAnswers = quizSession.answers as {
    submitted?: Record<string, string | Record<string, string>>;
    feedback?: Array<{
      questionId: string;
      type: "MCQ" | "CLOZE" | "PARAPHRASE";
      isCorrect: boolean;
      userAnswer: string | Record<string, string>;
      correctAnswer: string | Record<string, string>;
      explanation: string;
      missedVocabIds: string[];
    }>;
    flaggedForSrsCount?: number;
  } | null;

  return (
    <AppShell dueCount={dueCount}>
      <PracticeRunner
        sessionId={quizSession.id}
        lessonId={quizSession.lessonId}
        questions={questions}
        initialCompleted={Boolean(quizSession.completedAt)}
        initialScore={quizSession.score}
        initialFeedback={savedAnswers?.feedback ?? null}
        initialSubmitted={savedAnswers?.submitted ?? null}
        initialFlaggedCount={savedAnswers?.flaggedForSrsCount ?? 0}
      />
    </AppShell>
  );
}
