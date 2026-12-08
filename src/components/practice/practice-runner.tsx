"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/primitives";
import { speakEnglishTerm } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n/locale-provider";
import type { QuizQuestion } from "@/lib/ai/schemas";

interface QuestionFeedback {
  questionId: string;
  type: QuizQuestion["type"];
  isCorrect: boolean;
  userAnswer: string | Record<string, string>;
  correctAnswer: string | Record<string, string>;
  explanation: string;
  missedVocabIds: string[];
}

interface PracticeRunnerProps {
  sessionId: string;
  lessonId: string | null;
  questions: QuizQuestion[];
  initialCompleted: boolean;
  initialScore: number | null;
  initialFeedback: QuestionFeedback[] | null;
  initialSubmitted: Record<string, string | Record<string, string>> | null;
  initialFlaggedCount: number;
}

export function PracticeRunner({
  sessionId,
  lessonId,
  questions,
  initialCompleted,
  initialScore,
  initialFeedback,
  initialSubmitted,
  initialFlaggedCount,
}: PracticeRunnerProps) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<
    Record<string, string | Record<string, string>>
  >(initialSubmitted ?? {});
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(initialCompleted);
  const [score, setScore] = useState<number | null>(initialScore);
  const [feedback, setFeedback] = useState<QuestionFeedback[] | null>(
    initialFeedback
  );
  const [flaggedCount, setFlaggedCount] = useState<number>(initialFlaggedCount);
  const [error, setError] = useState<string | null>(null);

  // Selected term state for Paraphrase Matching questions
  const [activeMatchTerm, setActiveMatchTerm] = useState<Record<string, string>>(
    {}
  );

  // Deterministically shuffled paraphrase options per PARAPHRASE question
  const shuffledParaphrases = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of questions) {
      if (q.type === "PARAPHRASE") {
        const list = q.pairs.map((p) => p.paraphrase);
        for (let i = list.length - 1; i > 0; i--) {
          const j = (i * 7 + q.id.charCodeAt(q.id.length - 1)) % (i + 1);
          const tmp = list[i]!;
          list[i] = list[j]!;
          list[j] = tmp;
        }
        map[q.id] = list;
      }
    }
    return map;
  }, [questions]);

  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    if (q.type === "PARAPHRASE") {
      if (!a || typeof a !== "object") return false;
      return Object.keys(a).length === q.pairs.length;
    }
    return typeof a === "string" && a.trim().length > 0;
  }).length;

  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  function setSingleAnswer(questionId: string, val: string) {
    if (completed) return;
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  }

  function setParaphrasePair(
    questionId: string,
    term: string,
    paraphrase: string
  ) {
    if (completed) return;
    setAnswers((prev) => {
      const current =
        prev[questionId] && typeof prev[questionId] === "object"
          ? { ...(prev[questionId] as Record<string, string>) }
          : {};
      // Remove paraphrase if already assigned to another term
      for (const k of Object.keys(current)) {
        if (current[k] === paraphrase) delete current[k];
      }
      current[term] = paraphrase;
      return { ...prev, [questionId]: current };
    });
    setActiveMatchTerm((prev) => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  }

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quizzes/${sessionId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit quiz.");
        return;
      }
      setScore(data.score);
      setFeedback(data.feedback);
      setFlaggedCount(data.flaggedForSrsIds?.length ?? 0);
      setCompleted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network error while grading quiz.");
    } finally {
      setSubmitting(false);
    }
  }

  const feedbackById = useMemo(() => {
    const map = new Map<string, QuestionFeedback>();
    if (feedback) {
      for (const f of feedback) map.set(f.questionId, f);
    }
    return map;
  }, [feedback]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={lessonId ? `/lessons/${lessonId}` : "/vault"}
            className="rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 hover:bg-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              {t.practice.title}
            </h1>
            <p className="text-xs text-zinc-500">
              {t.practice.subtitle}
            </p>
          </div>
        </div>

        <Badge variant="default">
          {answeredCount}/{questions.length} {t.practice.answered}
        </Badge>
      </div>

      {/* Results Summary Card when graded */}
      {completed && score !== null && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-700" />
                <h2 className="text-xl font-bold text-zinc-950">
                  {t.practice.scoreTitle} {score} / {questions.length} (
                  {Math.round((score / Math.max(questions.length, 1)) * 100)}%)
                </h2>
              </div>
              <p className="mt-1 text-sm text-zinc-600">
                {flaggedCount > 0
                  ? `${flaggedCount} ${t.practice.flaggedNotice}`
                  : t.practice.perfectNotice}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {flaggedCount > 0 && (
                <Button variant="amber" asChild>
                  <Link href="/review">
                    <BrainCircuit className="h-4 w-4" />
                    {t.practice.reviewFlaggedBtn}
                  </Link>
                </Button>
              )}
              <Button variant="outline" asChild>
                <Link href="/vault">{t.practice.openVaultBtn}</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {!completed && (
        <div className="space-y-1.5">
          <Progress value={progressPct} />
          <p className="text-right text-xs text-zinc-500">
            {progressPct}
            {t.practice.completedPct}
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Question Cards */}
      <div className="space-y-5">
        {questions.map((q, idx) => {
          const fb = feedbackById.get(q.id);
          return (
            <div
              key={q.id}
              className={cn(
                "rounded-2xl border bg-white p-6 shadow-xs transition-colors",
                fb
                  ? fb.isCorrect
                    ? "border-emerald-300 bg-emerald-50/20"
                    : "border-rose-300 bg-rose-50/20"
                  : "border-zinc-200/90"
              )}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-xs font-bold text-zinc-700">
                    {idx + 1}
                  </span>
                  <Badge
                    variant={
                      q.type === "MCQ"
                        ? "default"
                        : q.type === "CLOZE"
                          ? "sky"
                          : "amber"
                    }
                  >
                    {q.type === "MCQ"
                      ? t.practice.typeMcq
                      : q.type === "CLOZE"
                        ? t.practice.typeCloze
                        : t.practice.typeParaphrase}
                  </Badge>
                </div>

                {fb && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold",
                      fb.isCorrect ? "text-emerald-700" : "text-rose-700"
                    )}
                  >
                    {fb.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> {t.practice.correct}
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" /> {t.practice.needsReview}
                      </>
                    )}
                  </span>
                )}
              </div>

              {/* TYPE 1: MCQ */}
              {q.type === "MCQ" && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="whitespace-pre-line text-base font-medium leading-relaxed text-zinc-900">
                      {q.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => speakEnglishTerm(q.term)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-indigo-700 cursor-pointer"
                      title={`Pronounce ${q.term}`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt;
                      const isCorrectOpt = completed && opt === q.correctAnswer;
                      const isWrongSelected =
                        completed && selected && opt !== q.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={completed}
                          onClick={() => setSingleAnswer(q.id, opt)}
                          className={cn(
                            "rounded-xl border px-4 py-3 text-left text-sm transition-all cursor-pointer",
                            isCorrectOpt
                              ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900"
                              : isWrongSelected
                                ? "border-rose-500 bg-rose-50 text-rose-900"
                                : selected
                                  ? "border-indigo-600 bg-indigo-50 font-medium text-indigo-950 ring-1 ring-indigo-600"
                                  : "border-zinc-200 bg-white text-zinc-800 hover:border-indigo-300 hover:bg-zinc-50"
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TYPE 2: CLOZE (NEW CONTEXT) */}
              {q.type === "CLOZE" && (
                <div className="space-y-4">
                  <p className="font-serif text-lg leading-relaxed text-zinc-900">
                    {q.sentenceWithBlank.split("_____").map((part, i, arr) => (
                      <span key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="mx-1 inline-block min-w-[110px] border-b-2 border-indigo-500 px-2 text-center font-sans text-base font-semibold text-indigo-800">
                            {typeof answers[q.id] === "string" && answers[q.id]
                              ? (answers[q.id] as string)
                              : "_____"}
                          </span>
                        )}
                      </span>
                    ))}
                  </p>
                  {q.hint && (
                    <p className="text-xs text-zinc-500">
                      <strong>Hint:</strong> {q.hint}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt;
                      const isCorrectOpt = completed && opt === q.correctAnswer;
                      const isWrongSelected =
                        completed && selected && opt !== q.correctAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={completed}
                          onClick={() => setSingleAnswer(q.id, opt)}
                          className={cn(
                            "rounded-lg border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer",
                            isCorrectOpt
                              ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                              : isWrongSelected
                                ? "border-rose-500 bg-rose-50 text-rose-900"
                                : selected
                                  ? "border-indigo-600 bg-indigo-700 text-white"
                                  : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-indigo-300"
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {!completed && (
                    <div className="max-w-xs">
                      <Input
                        placeholder="Or type the exact term..."
                        value={
                          typeof answers[q.id] === "string"
                            ? (answers[q.id] as string)
                            : ""
                        }
                        onChange={(e) => setSingleAnswer(q.id, e.target.value)}
                        className="h-9 text-sm"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TYPE 3: PARAPHRASE MATCHING */}
              {q.type === "PARAPHRASE" && (
                <div className="space-y-4">
                  <p className="text-sm font-medium text-zinc-800">
                    {q.prompt}{" "}
                    {!completed && (
                      <span className="text-xs font-normal text-zinc-500">
                        (Click a term on the left, then click its paraphrase on
                        the right)
                      </span>
                    )}
                  </p>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Target IELTS Terms
                      </span>
                      {q.pairs.map((pair) => {
                        const pairMap =
                          (answers[q.id] as Record<string, string> | undefined) ??
                          {};
                        const chosen = pairMap[pair.term];
                        const isSelected = activeMatchTerm[q.id] === pair.term;
                        const pairCorrect =
                          completed &&
                          chosen?.toLowerCase() === pair.paraphrase.toLowerCase();

                        return (
                          <button
                            key={pair.term}
                            type="button"
                            disabled={completed}
                            onClick={() =>
                              setActiveMatchTerm((prev) => ({
                                ...prev,
                                [q.id]: pair.term,
                              }))
                            }
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer",
                              completed
                                ? pairCorrect
                                  ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                                  : "border-rose-400 bg-rose-50 text-rose-950"
                                : isSelected
                                  ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-300"
                                  : chosen
                                    ? "border-indigo-300 bg-indigo-50/40"
                                    : "border-zinc-200 hover:border-indigo-300"
                            )}
                          >
                            <span className="font-semibold">{pair.term}</span>
                            {chosen ? (
                              <Badge variant="default" className="max-w-[55%] truncate">
                                → {chosen}
                              </Badge>
                            ) : (
                              <span className="text-xs text-zinc-400">
                                Select...
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Academic Paraphrases / Synonyms
                      </span>
                      {(shuffledParaphrases[q.id] ?? []).map((para) => {
                        const pairMap =
                          (answers[q.id] as Record<string, string> | undefined) ??
                          {};
                        const assignedTerm = Object.entries(pairMap).find(
                          ([, val]) => val === para
                        )?.[0];
                        const waitingTerm = activeMatchTerm[q.id];

                        return (
                          <button
                            key={para}
                            type="button"
                            disabled={completed || !waitingTerm}
                            onClick={() => {
                              if (waitingTerm) {
                                setParaphrasePair(q.id, waitingTerm, para);
                              }
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all",
                              waitingTerm && !completed
                                ? "cursor-pointer border-amber-300 bg-amber-50/40 hover:border-indigo-500 hover:bg-indigo-50"
                                : "border-zinc-200 bg-zinc-50/60",
                              assignedTerm && "border-indigo-300 bg-indigo-50/30"
                            )}
                          >
                            <span>{para}</span>
                            {assignedTerm && (
                              <Badge variant="secondary">{assignedTerm}</Badge>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Post-Submission Explanation */}
              {fb && (
                <div className="mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 text-xs text-zinc-700 space-y-1">
                  {!fb.isCorrect && typeof fb.correctAnswer === "string" && (
                    <p className="font-semibold text-emerald-800">
                      Correct answer: {fb.correctAnswer}
                    </p>
                  )}
                  {!fb.isCorrect && typeof fb.correctAnswer === "object" && (
                    <div className="space-y-0.5 text-emerald-800">
                      <p className="font-semibold">Correct pairs:</p>
                      {Object.entries(fb.correctAnswer).map(([t, p]) => (
                        <p key={t}>
                          • <strong>{t}</strong> → {p}
                        </p>
                      ))}
                    </div>
                  )}
                  <p>{fb.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!completed && (
        <div className="flex justify-end pb-10">
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={submitting || answeredCount === 0}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t.practice.submitGradeBtn} ({answeredCount}/{questions.length})
          </Button>
        </div>
      )}
    </div>
  );
}
