-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "SkillType" AS ENUM ('READING', 'LISTENING');

-- CreateEnum
CREATE TYPE "LessonStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "MasteryLevel" AS ENUM ('NEW', 'LEARNING', 'MASTERED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password" TEXT,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "skill" "SkillType" NOT NULL,
    "topic" TEXT,
    "status" "LessonStatus" NOT NULL DEFAULT 'READY',
    "rawContent" TEXT,
    "audioUrl" TEXT,
    "imageUrls" TEXT[],
    "durationSec" DOUBLE PRECISION,
    "errorMessage" TEXT,
    "preHighlights" JSONB,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranscriptSegment" (
    "id" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "orderIdx" INTEGER NOT NULL,
    "speaker" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "TranscriptSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deck" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Deck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT,
    "deckId" TEXT,
    "term" TEXT NOT NULL,
    "normalizedTerm" TEXT NOT NULL,
    "ipa" TEXT,
    "pos" TEXT,
    "meaningVi" TEXT,
    "contextSentence" TEXT NOT NULL,
    "synonyms" TEXT[],
    "topic" TEXT,
    "exampleSentence" TEXT,
    "isEnriched" BOOLEAN NOT NULL DEFAULT false,
    "mastery" "MasteryLevel" NOT NULL DEFAULT 'NEW',
    "easeFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "intervalDays" INTEGER NOT NULL DEFAULT 0,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "nextReviewAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DictionaryCache" (
    "word" TEXT NOT NULL,
    "ipa" TEXT,
    "pos" TEXT,
    "meaningVi" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DictionaryCache_pkey" PRIMARY KEY ("word")
);

-- CreateTable
CREATE TABLE "ContextLookupCache" (
    "cacheKey" TEXT NOT NULL,
    "normalizedTerm" TEXT NOT NULL,
    "ipa" TEXT,
    "pos" TEXT,
    "meaningVi" TEXT NOT NULL,
    "synonyms" TEXT[],
    "topic" TEXT,
    "exampleSentence" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContextLookupCache_pkey" PRIMARY KEY ("cacheKey")
);

-- CreateTable
CREATE TABLE "QuizSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT,
    "deckId" TEXT,
    "questions" JSONB NOT NULL,
    "answers" JSONB,
    "score" INTEGER,
    "total" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Lesson_userId_createdAt_idx" ON "Lesson"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "TranscriptSegment_lessonId_orderIdx_idx" ON "TranscriptSegment"("lessonId", "orderIdx");

-- CreateIndex
CREATE INDEX "Deck_userId_createdAt_idx" ON "Deck"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VocabEntry_userId_nextReviewAt_idx" ON "VocabEntry"("userId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "VocabEntry_userId_normalizedTerm_idx" ON "VocabEntry"("userId", "normalizedTerm");

-- CreateIndex
CREATE INDEX "VocabEntry_lessonId_idx" ON "VocabEntry"("lessonId");

-- CreateIndex
CREATE INDEX "VocabEntry_deckId_idx" ON "VocabEntry"("deckId");

-- CreateIndex
CREATE INDEX "ContextLookupCache_normalizedTerm_idx" ON "ContextLookupCache"("normalizedTerm");

-- CreateIndex
CREATE INDEX "QuizSession_userId_createdAt_idx" ON "QuizSession"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranscriptSegment" ADD CONSTRAINT "TranscriptSegment_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabEntry" ADD CONSTRAINT "VocabEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabEntry" ADD CONSTRAINT "VocabEntry_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabEntry" ADD CONSTRAINT "VocabEntry_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSession" ADD CONSTRAINT "QuizSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

