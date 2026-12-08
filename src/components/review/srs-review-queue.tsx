"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BrainCircuit,
  CheckCircle2,
  Eye,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/primitives";
import { speakEnglishTerm } from "@/lib/speech";
import { escapeRegex } from "@/lib/utils";
import { useI18n } from "@/components/i18n/locale-provider";
import type { SrsRating } from "@/lib/srs/sm2";

interface DueCard {
  id: string;
  term: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string | null;
  contextSentence: string;
  synonyms: string[];
  topic: string | null;
  exampleSentence: string | null;
  mastery: "NEW" | "LEARNING" | "MASTERED";
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  deck: { id: string; name: string } | null;
  lesson: { id: string; title: string; skill: "READING" | "LISTENING" } | null;
  intervalPreview: Record<SrsRating, number>;
}

interface SrsReviewQueueProps {
  initialCards: DueCard[];
}

export function SrsReviewQueue({ initialCards }: SrsReviewQueueProps) {
  const { t } = useI18n();
  const [queue, setQueue] = useState<DueCard[]>(initialCards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stats, setStats] = useState({ AGAIN: 0, GOOD: 0, EASY: 0 });

  const total = queue.length;
  const currentCard = queue[currentIndex];
  const isFinished = currentIndex >= total;

  const handleRate = useCallback(
    async (rating: SrsRating) => {
      if (!currentCard || submitting) return;
      setSubmitting(true);
      try {
        const res = await fetch("/api/srs/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vocabId: currentCard.id, rating }),
        });
        if (res.ok) {
          setStats((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
          setFlipped(false);
          setCurrentIndex((i) => i + 1);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [currentCard, submitting]
  );

  // Keyboard shortcuts: Space to flip, 1/2/3 to rate
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (isFinished) return;
      if (e.code === "Space" && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped) {
        if (e.key === "1") void handleRate("AGAIN");
        if (e.key === "2") void handleRate("GOOD");
        if (e.key === "3") void handleRate("EASY");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flipped, handleRate, isFinished]);

  async function reloadDueQueue() {
    const res = await fetch("/api/srs/due");
    if (res.ok) {
      const data = await res.json();
      setQueue(data.cards || []);
      setCurrentIndex(0);
      setFlipped(false);
      setStats({ AGAIN: 0, GOOD: 0, EASY: 0 });
    }
  }

  if (total === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-10 text-center shadow-xs">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-4 text-2xl font-bold text-zinc-950">
          {t.review.allCaughtUpTitle}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {t.review.allCaughtUpDesc}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/import">{t.review.importNewLesson}</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/vault">{t.review.browseVault}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isFinished) {
    const reviewed = stats.AGAIN + stats.GOOD + stats.EASY;
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-indigo-200 bg-white p-10 text-center shadow-xs">
        <Sparkles className="mx-auto h-12 w-12 text-indigo-700" />
        <h1 className="mt-4 text-2xl font-bold text-zinc-950">
          {t.review.sessionCompleteTitle} ({reviewed})
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {t.review.sessionCompleteDesc}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
            <p className="text-2xl font-bold text-rose-700">{stats.AGAIN}</p>
            <p className="text-xs text-rose-800">{t.review.againHard}</p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
            <p className="text-2xl font-bold text-indigo-700">{stats.GOOD}</p>
            <p className="text-xs text-indigo-800">{t.review.goodMedium}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-2xl font-bold text-emerald-700">{stats.EASY}</p>
            <p className="text-xs text-emerald-800">{t.review.easyMastered}</p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button variant="secondary" onClick={reloadDueQueue}>
            <RotateCcw className="h-4 w-4" />
            {t.review.checkMoreDue}
          </Button>
          <Button asChild>
            <Link href="/dashboard">{t.review.backDashboard}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round((currentIndex / Math.max(total, 1)) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-indigo-700" />
          <h1 className="text-xl font-bold text-zinc-950">
            {t.review.headerTitle}
          </h1>
        </div>
        <span className="font-mono text-xs font-semibold text-zinc-500">
          {t.review.cardProgress} {currentIndex + 1} / {total}
        </span>
      </div>

      <Progress value={progressPct} />

      {currentCard && (
        <div className="rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-md sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  currentCard.mastery === "MASTERED"
                    ? "emerald"
                    : currentCard.mastery === "LEARNING"
                      ? "amber"
                      : "secondary"
                }
              >
                {currentCard.mastery}
              </Badge>
              {currentCard.pos && (
                <Badge variant="default">{currentCard.pos}</Badge>
              )}
              {currentCard.topic && (
                <Badge variant="outline">{currentCard.topic}</Badge>
              )}
              {currentCard.deck && (
                <Badge variant="sky">{currentCard.deck.name}</Badge>
              )}
            </div>
            <span className="font-mono text-[11px] text-zinc-400">
              EF {currentCard.easeFactor.toFixed(2)} • Reps{" "}
              {currentCard.repetitions}
            </span>
          </div>

          {/* FRONT: Term + Pronunciation + Original Context Sentence (NEVER in isolation) */}
          <div className="mt-8 text-center">
            <div className="inline-flex items-center gap-3">
              <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
                {currentCard.term}
              </h2>
              <button
                type="button"
                onClick={() => speakEnglishTerm(currentCard.term)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 transition-colors hover:bg-indigo-100 cursor-pointer"
                title="Listen to pronunciation"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
            {currentCard.ipa && (
              <p className="mt-1.5 font-mono text-sm text-zinc-500">
                {currentCard.ipa}
              </p>
            )}
          </div>

          <div className="mt-7 rounded-2xl border border-zinc-200/80 bg-[#faf9f5] p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {t.review.originalContextLabel}
            </span>
            <p className="mt-2 font-serif text-lg leading-relaxed text-zinc-800">
              &ldquo;
              {currentCard.contextSentence
                .split(new RegExp(`(${escapeRegex(currentCard.term)})`, "gi"))
                .map((part, i) =>
                  part.toLowerCase() === currentCard.term.toLowerCase() ? (
                    <mark
                      key={i}
                      className="rounded bg-indigo-100 px-1.5 py-0.5 font-semibold text-indigo-950"
                    >
                      {part}
                    </mark>
                  ) : (
                    <span key={i}>{part}</span>
                  )
                )}
              &rdquo;
            </p>
          </div>

          {/* BACK: Revealed Meaning, Paraphrases & Rating Controls */}
          {!flipped ? (
            <div className="mt-8 flex flex-col items-center">
              <Button
                size="lg"
                className="w-full max-w-xs"
                onClick={() => setFlipped(true)}
              >
                <Eye className="h-4 w-4" />
                {t.review.revealMeaningBtn}
              </Button>
              <span className="mt-2 text-xs text-zinc-400">
                {t.review.flipTipPrefix}{" "}
                <kbd className="rounded border px-1.5 py-0.5 font-mono">
                  Space
                </kbd>{" "}
                {t.review.flipTipSuffix}
              </span>
            </div>
          ) : (
            <div className="mt-7 space-y-5 border-t border-zinc-200 pt-6">
              <div className="rounded-2xl bg-indigo-50/80 p-4 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  {t.review.meaningViLabel}
                </span>
                <p className="mt-1 text-xl font-bold text-indigo-950">
                  {currentCard.meaningVi || t.review.noMeaningSaved}
                </p>
              </div>

              {currentCard.synonyms.length > 0 && (
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.review.synonymsLabel}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {currentCard.synonyms.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {currentCard.exampleSentence && (
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.review.exampleLabel}
                  </span>
                  <p className="mt-1 text-sm text-zinc-700">
                    {currentCard.exampleSentence}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 pt-2">
                <Button
                  variant="destructive"
                  className="h-14 flex-col gap-0.5"
                  disabled={submitting}
                  onClick={() => handleRate("AGAIN")}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span className="text-sm font-bold">{t.review.againHard}</span>
                      <span className="text-[11px] opacity-90">
                        [1] {currentCard.intervalPreview.AGAIN}d
                      </span>
                    </>
                  )}
                </Button>

                <Button
                  variant="default"
                  className="h-14 flex-col gap-0.5"
                  disabled={submitting}
                  onClick={() => handleRate("GOOD")}
                >
                  <span className="text-sm font-bold">{t.review.goodMedium}</span>
                  <span className="text-[11px] opacity-90">
                    [2] {currentCard.intervalPreview.GOOD}d
                  </span>
                </Button>

                <Button
                  variant="emerald"
                  className="h-14 flex-col gap-0.5"
                  disabled={submitting}
                  onClick={() => handleRate("EASY")}
                >
                  <span className="text-sm font-bold">{t.review.easyMastered}</span>
                  <span className="text-[11px] opacity-90">
                    [3] {currentCard.intervalPreview.EASY}d
                  </span>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
