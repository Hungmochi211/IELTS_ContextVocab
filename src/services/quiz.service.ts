import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  generateDynamicQuiz,
  QuizQuestionSchema,
  type QuizQuestion,
} from "@/lib/ai";
import { buildMissedQuizSrsReset } from "@/lib/srs/sm2";
import { ServiceError } from "@/services/lesson.service";
import { z } from "zod";

export async function createQuizSession(
  userId: string,
  params: {
    lessonId?: string;
    deckId?: string;
    types: Array<"MCQ" | "CLOZE" | "PARAPHRASE">;
    count: number;
  }
) {
  if (params.lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: params.lessonId },
      select: { userId: true },
    });
    if (!lesson) throw new ServiceError("Lesson not found.", 404);
    if (lesson.userId !== userId) throw new ServiceError("Forbidden.", 403);
  }

  if (params.deckId) {
    const deck = await prisma.deck.findUnique({
      where: { id: params.deckId },
      select: { userId: true },
    });
    if (!deck) throw new ServiceError("Deck not found.", 404);
    if (deck.userId !== userId) throw new ServiceError("Forbidden.", 403);
  }

  const vocabs = await prisma.vocabEntry.findMany({
    where: {
      userId,
      ...(params.lessonId ? { lessonId: params.lessonId } : {}),
      ...(params.deckId ? { deckId: params.deckId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  if (vocabs.length === 0) {
    throw new ServiceError(
      "No vocabulary items found to generate a practice quiz. Save or pin at least one word first.",
      422
    );
  }

  const effectiveCount = Math.max(
    1,
    Math.min(params.count, Math.max(vocabs.length * 2, 3), 15)
  );

  const { questions, source } = await generateDynamicQuiz({
    vocabs: vocabs.map((v) => ({
      id: v.id,
      term: v.term,
      pos: v.pos,
      meaningVi: v.meaningVi,
      contextSentence: v.contextSentence,
      synonyms: v.synonyms,
      topic: v.topic,
    })),
    types: params.types,
    count: effectiveCount,
  });

  const session = await prisma.quizSession.create({
    data: {
      userId,
      lessonId: params.lessonId ?? null,
      deckId: params.deckId ?? null,
      questions: questions as unknown as Prisma.InputJsonValue,
      total: questions.length,
    },
  });

  return { session, questions, source };
}

export async function getOwnedQuizSession(userId: string, sessionId: string) {
  const session = await prisma.quizSession.findUnique({
    where: { id: sessionId },
  });
  if (!session) throw new ServiceError("Quiz session not found.", 404);
  if (session.userId !== userId) throw new ServiceError("Forbidden.", 403);
  return session;
}

export interface QuizQuestionFeedback {
  questionId: string;
  type: QuizQuestion["type"];
  isCorrect: boolean;
  userAnswer: string | Record<string, string>;
  correctAnswer: string | Record<string, string>;
  explanation: string;
  missedVocabIds: string[];
}

export async function gradeQuizSession(
  userId: string,
  sessionId: string,
  submittedAnswers: Record<string, string | Record<string, string>>
) {
  const session = await getOwnedQuizSession(userId, sessionId);

  const parsedQuestions = z.array(QuizQuestionSchema).safeParse(session.questions);
  if (!parsedQuestions.success) {
    throw new ServiceError("Corrupted quiz questions payload.", 500);
  }

  const questions = parsedQuestions.data;
  const feedback: QuizQuestionFeedback[] = [];
  const missedVocabIds = new Set<string>();
  let score = 0;

  for (const q of questions) {
    const rawAns = submittedAnswers[q.id];

    if (q.type === "MCQ" || q.type === "CLOZE") {
      const userAnswer = typeof rawAns === "string" ? rawAns.trim() : "";
      const isCorrect =
        userAnswer.toLowerCase() === q.correctAnswer.trim().toLowerCase();
      if (isCorrect) {
        score++;
      } else {
        missedVocabIds.add(q.vocabId);
      }

      feedback.push({
        questionId: q.id,
        type: q.type,
        isCorrect,
        userAnswer,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        missedVocabIds: isCorrect ? [] : [q.vocabId],
      });
    } else {
      const userMap: Record<string, string> =
        rawAns && typeof rawAns === "object" ? rawAns : {};
      const correctMap: Record<string, string> = {};
      const qMissed: string[] = [];
      let allPairsRight = true;

      for (const pair of q.pairs) {
        correctMap[pair.term] = pair.paraphrase;
        const chosen = (userMap[pair.term] ?? "").trim().toLowerCase();
        if (chosen !== pair.paraphrase.trim().toLowerCase()) {
          allPairsRight = false;
          qMissed.push(pair.vocabId);
          missedVocabIds.add(pair.vocabId);
        }
      }

      if (allPairsRight) score++;

      feedback.push({
        questionId: q.id,
        type: q.type,
        isCorrect: allPairsRight,
        userAnswer: userMap,
        correctAnswer: correctMap,
        explanation: q.explanation,
        missedVocabIds: qMissed,
      });
    }
  }

  const now = new Date();
  const missedList = Array.from(missedVocabIds);

  // Flag missed words for earlier SRS review (per spec.md FR-05)
  if (missedList.length > 0) {
    const ownedMissed = await prisma.vocabEntry.findMany({
      where: {
        userId,
        id: { in: missedList },
      },
      select: {
        id: true,
        easeFactor: true,
        intervalDays: true,
        repetitions: true,
      },
    });

    await prisma.$transaction(
      ownedMissed.map((v) => {
        const reset = buildMissedQuizSrsReset(
          {
            easeFactor: v.easeFactor,
            intervalDays: v.intervalDays,
            repetitions: v.repetitions,
          },
          now
        );
        return prisma.vocabEntry.update({
          where: { id: v.id },
          data: {
            easeFactor: reset.easeFactor,
            intervalDays: reset.intervalDays,
            repetitions: reset.repetitions,
            nextReviewAt: reset.nextReviewAt,
            mastery: reset.mastery,
          },
        });
      })
    );
  }

  const updated = await prisma.quizSession.update({
    where: { id: sessionId },
    data: {
      score,
      total: questions.length,
      completedAt: now,
      answers: {
        submitted: submittedAnswers,
        feedback,
        flaggedForSrsCount: missedList.length,
      } as unknown as Prisma.InputJsonValue,
    },
  });

  return {
    session: updated,
    score,
    total: questions.length,
    feedback,
    flaggedForSrsIds: missedList,
  };
}
