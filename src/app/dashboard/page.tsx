import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FolderKanban,
  Headphones,
  PlusCircle,
  Sparkles,
  Target,
} from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerI18n } from "@/lib/i18n/server";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const { locale, t } = await getServerI18n();
  const now = new Date();

  const [
    dbUser,
    lessons,
    totalVocabs,
    masteredVocabs,
    dueCount,
    decks,
    recentQuizzes,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, targetBand: true },
    }),
    prisma.lesson.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: {
        _count: { select: { vocabs: true, segments: true } },
      },
    }),
    prisma.vocabEntry.count({ where: { userId } }),
    prisma.vocabEntry.count({ where: { userId, mastery: "MASTERED" } }),
    prisma.vocabEntry.count({
      where: { userId, nextReviewAt: { lte: now } },
    }),
    prisma.deck.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { _count: { select: { vocabs: true } } },
    }),
    prisma.quizSession.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const dateLocale = locale === "vi" ? "vi-VN" : "en-US";
  const displayName = dbUser?.name || session?.user?.name || "Scholar";

  return (
    <AppShell dueCount={dueCount}>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                {t.dashboard.welcome} {displayName}
              </h1>
              {dbUser?.targetBand && (
                <Link href="/profile">
                  <Badge variant="default" className="cursor-pointer">
                    <Target className="mr-1 h-3 w-3" />
                    {t.dashboard.targetBandBadge} {dbUser.targetBand.toFixed(1)}
                  </Badge>
                </Link>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-600">{t.dashboard.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" asChild>
              <Link href="/review">
                <BrainCircuit className="h-4 w-4 text-amber-600" />
                {t.dashboard.reviewDueBtn} ({dueCount})
              </Link>
            </Button>
            <Button asChild>
              <Link href="/import">
                <PlusCircle className="h-4 w-4" />
                {t.dashboard.importLessonBtn}
              </Link>
            </Button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-sm text-zinc-500">
                <span>{t.dashboard.kpiSavedTerms}</span>
                <Sparkles className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-zinc-950">
                {totalVocabs}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {masteredVocabs} {t.dashboard.kpiMasteredAcross} {decks.length}{" "}
                deck(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-sm text-zinc-500">
                <span>{t.dashboard.kpiDueSrs}</span>
                <BrainCircuit className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-amber-700">
                {dueCount}
              </p>
              <Link
                href="/review"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
              >
                {t.dashboard.kpiStartSm2} <ArrowRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-sm text-zinc-500">
                <span>{t.dashboard.kpiImportedLessons}</span>
                <BookOpen className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-zinc-950">
                {lessons.length}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {lessons.filter((l) => l.skill === "READING").length} Reading •{" "}
                {lessons.filter((l) => l.skill === "LISTENING").length} Listening
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-sm text-zinc-500">
                <span>{t.dashboard.kpiPracticeQuizzes}</span>
                <CheckCircle2 className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-zinc-950">
                {recentQuizzes.length}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {t.dashboard.kpiQuizDesc}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Lessons */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-900">
                {t.dashboard.yourLessons}
              </h2>
              <Link
                href="/import"
                className="text-sm font-medium text-indigo-700 hover:underline"
              >
                {t.dashboard.importNewMaterial}
              </Link>
            </div>

            {lessons.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <BookOpen className="h-10 w-10 text-zinc-300" />
                  <h3 className="mt-3 text-base font-semibold text-zinc-900">
                    {t.dashboard.noLessonsTitle}
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-zinc-500">
                    {t.dashboard.noLessonsDesc}
                  </p>
                  <Button className="mt-5" asChild>
                    <Link href="/import">{t.dashboard.goToImportHub}</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2">
                {lessons.map((lesson) => (
                  <Link
                    key={lesson.id}
                    href={`/lessons/${lesson.id}`}
                    className="group block"
                  >
                    <Card className="h-full transition-all group-hover:border-indigo-300 group-hover:shadow-md">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant={
                              lesson.skill === "READING" ? "default" : "sky"
                            }
                          >
                            {lesson.skill === "READING" ? (
                              <BookOpen className="mr-1 h-3 w-3" />
                            ) : (
                              <Headphones className="mr-1 h-3 w-3" />
                            )}
                            {lesson.skill}
                          </Badge>
                          {lesson.status === "PROCESSING" ? (
                            <Badge variant="amber">
                              {t.dashboard.statusProcessing}
                            </Badge>
                          ) : lesson.status === "FAILED" ? (
                            <Badge variant="rose">
                              {t.dashboard.statusFailed}
                            </Badge>
                          ) : lesson.completedAt ? (
                            <Badge variant="emerald">
                              {t.dashboard.statusCompleted}
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              {t.dashboard.statusInProgress}
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="mt-2 line-clamp-2 text-base group-hover:text-indigo-800">
                          {lesson.title}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-2 text-xs">
                          <span>{lesson.topic || "General IELTS"}</span>
                          <span>•</span>
                          <span>
                            {lesson._count.vocabs} {t.dashboard.savedTermsCount}
                          </span>
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex items-center justify-between text-xs text-zinc-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(lesson.createdAt).toLocaleDateString(
                              dateLocale
                            )}
                          </span>
                          <span className="font-medium text-indigo-700 group-hover:translate-x-0.5 transition-transform">
                            {t.dashboard.openWorkspace}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Rail: Decks & Recent Quizzes */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FolderKanban className="h-4 w-4 text-indigo-600" />
                    {t.dashboard.vocabDecks}
                  </CardTitle>
                  <Link
                    href="/vault"
                    className="text-xs font-medium text-indigo-700 hover:underline"
                  >
                    {t.dashboard.openVault}
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {decks.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    {t.dashboard.noDecksHint}
                  </p>
                ) : (
                  decks.map((deck) => (
                    <Link
                      key={deck.id}
                      href={`/vault?deckId=${deck.id}`}
                      className="flex items-center justify-between rounded-lg border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5 text-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <span className="truncate font-medium text-zinc-800">
                        {deck.name}
                      </span>
                      <Badge variant="secondary">{deck._count.vocabs}</Badge>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {t.dashboard.recentPractice}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {recentQuizzes.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    {t.dashboard.noPracticeHint}
                  </p>
                ) : (
                  recentQuizzes.map((q) => (
                    <Link
                      key={q.id}
                      href={`/practice/${q.id}`}
                      className="flex items-center justify-between rounded-lg border border-zinc-200/80 px-3 py-2 text-sm hover:border-indigo-300"
                    >
                      <div>
                        <p className="font-medium text-zinc-800">
                          {t.dashboard.practiceSetLabel}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {new Date(q.createdAt).toLocaleDateString(dateLocale)}
                        </p>
                      </div>
                      <Badge
                        variant={
                          q.completedAt
                            ? (q.score ?? 0) / Math.max(q.total, 1) >= 0.75
                              ? "emerald"
                              : "amber"
                            : "secondary"
                        }
                      >
                        {q.completedAt
                          ? `${q.score ?? 0}/${q.total}`
                          : t.dashboard.resume}
                      </Badge>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
