"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  EyeOff,
  Headphones,
  Loader2,
  Pin,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/primitives";
import { InteractiveText } from "./interactive-text";
import { ListeningWorkspace } from "./listening-workspace";
import { PostLessonVocabTable } from "./post-lesson-vocab-table";
import { parseReadingPassage } from "@/lib/text/tokenizer";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n/locale-provider";
import type {
  DeckSummary,
  LessonDetail,
  PreHighlightEntry,
  VocabItem,
  WorkspaceMode,
} from "./types";

interface LessonWorkspaceProps {
  initialLesson: LessonDetail;
  initialDecks: DeckSummary[];
}

export function LessonWorkspace({
  initialLesson,
  initialDecks,
}: LessonWorkspaceProps) {
  const { t } = useI18n();
  const [lesson, setLesson] = useState<LessonDetail>(initialLesson);
  const [vocabs, setVocabs] = useState<VocabItem[]>(initialLesson.vocabs);
  const [decks, setDecks] = useState<DeckSummary[]>(initialDecks);
  const [mode, setMode] = useState<WorkspaceMode>("STUDY");
  const [activeView, setActiveView] = useState<"WORKSPACE" | "VOCAB_TABLE">(
    initialLesson.completedAt ? "VOCAB_TABLE" : "WORKSPACE"
  );
  const [completing, setCompleting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Persist Study / Test mode preference
  useEffect(() => {
    const saved = window.localStorage.getItem("ielts_workspace_mode");
    if (saved === "STUDY" || saved === "TEST") {
      setMode(saved);
    }
  }, []);

  function handleModeToggle(isTestMode: boolean) {
    const next: WorkspaceMode = isTestMode ? "TEST" : "STUDY";
    setMode(next);
    window.localStorage.setItem("ielts_workspace_mode", next);
  }

  // Poll automatically when a Listening lesson is still PROCESSING
  useEffect(() => {
    if (lesson.status !== "PROCESSING") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/lessons/${lesson.id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.lesson) {
          setLesson(data.lesson);
          if (data.lesson.status !== "PROCESSING") {
            clearInterval(interval);
          }
        }
      } catch {
        // Ignore transient errors during polling
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [lesson.id, lesson.status]);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2400);
  }

  const parsedParagraphs = useMemo(
    () =>
      lesson.skill === "READING" && lesson.rawContent
        ? parseReadingPassage(lesson.rawContent)
        : [],
    [lesson.skill, lesson.rawContent]
  );

  const preHighlights: PreHighlightEntry[] = useMemo(
    () => (Array.isArray(lesson.preHighlights) ? lesson.preHighlights : []),
    [lesson.preHighlights]
  );

  async function handleSaveStudyVocab(payload: {
    term: string;
    contextSentence: string;
    ipa?: string | null;
    pos?: string | null;
    meaningVi?: string | null;
    synonyms?: string[];
    topic?: string | null;
    exampleSentence?: string | null;
    isEnriched: boolean;
  }) {
    setErrorBanner(null);
    const res = await fetch(`/api/lessons/${lesson.id}/vocabs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        mode: "STUDY",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorBanner(data.error || "Could not save vocabulary.");
      return;
    }
    setVocabs((prev) => {
      const idx = prev.findIndex((v) => v.id === data.vocab.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = data.vocab;
        return copy;
      }
      return [...prev, data.vocab];
    });
    showToast(`Saved "${data.vocab.term}" with source context`);
  }

  async function handlePinTestVocab(payload: {
    term: string;
    contextSentence: string;
  }) {
    setErrorBanner(null);
    const res = await fetch(`/api/lessons/${lesson.id}/vocabs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: payload.term,
        contextSentence: payload.contextSentence,
        mode: "TEST",
        isEnriched: false,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorBanner(data.error || "Could not pin item.");
      return;
    }
    setVocabs((prev) => {
      if (prev.some((v) => v.id === data.vocab.id)) return prev;
      return [...prev, data.vocab];
    });
    showToast(`Pinned "${data.vocab.term}" silently`);
  }

  async function handleRemoveVocab(vocabId: string) {
    const res = await fetch(`/api/vocabs/${vocabId}`, { method: "DELETE" });
    if (res.ok) {
      setVocabs((prev) => prev.filter((v) => v.id !== vocabId));
    }
  }

  async function handleCompleteLesson() {
    setErrorBanner(null);
    setCompleting(true);
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/complete`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || "Failed to complete lesson.");
        return;
      }
      setLesson((prev) => ({
        ...prev,
        completedAt: data.lesson.completedAt,
      }));
      setVocabs(data.lesson.vocabs || []);
      setActiveView("VOCAB_TABLE");
      showToast(
        data.enrichedCount > 0
          ? `Batch-enriched ${data.enrichedCount} pinned term(s) via AI!`
          : "Lesson completed — Vocabulary Table ready!"
      );
    } catch {
      setErrorBanner("Network error while completing lesson.");
    } finally {
      setCompleting(false);
    }
  }

  const pendingEnrichCount = vocabs.filter((v) => !v.isEnriched).length;

  return (
    <div className="space-y-5">
      {/* Top Workspace Control Bar */}
      <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <Link
              href="/dashboard"
              className="mt-0.5 rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-100"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={lesson.skill === "READING" ? "default" : "sky"}>
                  {lesson.skill === "READING" ? (
                    <BookOpen className="mr-1 h-3 w-3" />
                  ) : (
                    <Headphones className="mr-1 h-3 w-3" />
                  )}
                  {lesson.skill}
                </Badge>
                {lesson.topic && (
                  <Badge variant="secondary">{lesson.topic}</Badge>
                )}
                {lesson.completedAt && (
                  <Badge variant="emerald">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Completed
                  </Badge>
                )}
              </div>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-zinc-950">
                {lesson.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Persistent Study Mode vs. Test Mode Switch */}
            <div
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3.5 py-2 transition-colors",
                mode === "TEST"
                  ? "border-amber-300 bg-amber-50/80"
                  : "border-indigo-200 bg-indigo-50/60"
              )}
            >
              <span
                className={cn(
                  "text-xs font-semibold",
                  mode === "STUDY" ? "text-indigo-800" : "text-zinc-500"
                )}
              >
                {t.workspace.studyMode}
              </span>
              <Switch
                checked={mode === "TEST"}
                onCheckedChange={handleModeToggle}
                aria-label="Toggle Study Mode or Test Mode"
              />
              <span
                className={cn(
                  "text-xs font-semibold",
                  mode === "TEST" ? "text-amber-800" : "text-zinc-500"
                )}
              >
                {t.workspace.testMode}
              </span>
            </div>

            {/* Pinned / Saved Badge Counter */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800">
              <Pin
                className={cn(
                  "h-3.5 w-3.5",
                  mode === "TEST" ? "text-amber-600" : "text-indigo-600"
                )}
              />
              <span>
                {mode === "TEST" ? t.workspace.pinnedCount : t.workspace.savedCount}: {vocabs.length}
              </span>
            </div>

            {/* Complete Lesson CTA */}
            <Button
              onClick={handleCompleteLesson}
              disabled={completing || lesson.status !== "READY"}
              variant={mode === "TEST" ? "amber" : "default"}
            >
              {completing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {completing
                ? t.workspace.enrichingVocab
                : pendingEnrichCount > 0
                  ? `${t.workspace.completeAnalyze} ${pendingEnrichCount})`
                  : t.workspace.completeLesson}
            </Button>
          </div>
        </div>

        {/* Mode Info Strip + View Switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
          {mode === "TEST" ? (
            <div className="flex items-center gap-2 text-xs font-medium text-amber-800">
              <EyeOff className="h-4 w-4 shrink-0" />
              <span>
                <strong>{t.workspace.testModeBannerTitle}</strong>{" "}
                {t.workspace.testModeBannerDesc}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>{t.workspace.studyModeBannerTitle}</strong>{" "}
                {t.workspace.studyModeBannerDesc}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setActiveView("WORKSPACE")}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                activeView === "WORKSPACE"
                  ? "bg-white text-indigo-800 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              )}
            >
              {lesson.skill === "READING"
                ? t.workspace.tabReadingPassage
                : t.workspace.tabListeningPlayer}
            </button>
            <button
              type="button"
              onClick={() => setActiveView("VOCAB_TABLE")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                activeView === "VOCAB_TABLE"
                  ? "bg-white text-indigo-800 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              {t.workspace.tabVocabTable} ({vocabs.length})
            </button>
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {errorBanner}
        </div>
      )}

      {/* Async Processing / Failed Guard */}
      {lesson.status === "PROCESSING" ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-indigo-200 bg-white py-20 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-700" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-950">
            {t.workspace.processingAudioTitle}
          </h2>
          <p className="mt-1 max-w-md text-sm text-zinc-500">
            {t.workspace.processingAudioDesc}
          </p>
        </div>
      ) : lesson.status === "FAILED" ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
          <h2 className="mt-3 text-lg font-semibold text-rose-900">
            {t.workspace.processingFailedTitle}
          </h2>
          <p className="mt-1 text-sm text-rose-700">
            {lesson.errorMessage || "An error occurred during audio processing."}
          </p>
          <Button className="mt-4" asChild>
            <Link href="/import">{t.workspace.returnImportHub}</Link>
          </Button>
        </div>
      ) : activeView === "VOCAB_TABLE" ? (
        <PostLessonVocabTable
          lessonId={lesson.id}
          vocabs={vocabs}
          decks={decks}
          onVocabsChange={setVocabs}
          onDecksChange={setDecks}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Primary Reading / Listening Surface */}
          <div className="lg:col-span-8">
            {lesson.skill === "READING" ? (
              <article className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs sm:p-10">
                <div className="space-y-6 ielts-passage">
                  {parsedParagraphs.map((para) =>
                    para.isHeading ? (
                      <h2
                        key={para.id}
                        className="font-sans text-xl font-bold text-zinc-950"
                      >
                        {para.text}
                      </h2>
                    ) : (
                      <div key={para.id} className="flex items-start gap-4">
                        {para.label && (
                          <span className="mt-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 font-sans text-xs font-bold text-zinc-700">
                            {para.label}
                          </span>
                        )}
                        <div className="flex-1">
                          <InteractiveText
                            text={para.text}
                            mode={mode}
                            savedVocabs={vocabs}
                            preHighlights={preHighlights}
                            onSaveStudyVocab={handleSaveStudyVocab}
                            onPinTestVocab={handlePinTestVocab}
                          />
                        </div>
                      </div>
                    )
                  )}
                </div>
              </article>
            ) : (
              <ListeningWorkspace
                lessonId={lesson.id}
                audioUrl={lesson.audioUrl}
                durationSec={lesson.durationSec}
                segments={lesson.segments}
                mode={mode}
                savedVocabs={vocabs}
                preHighlights={preHighlights}
                onSegmentsChange={(nextSegs) =>
                  setLesson((prev) => ({ ...prev, segments: nextSegs }))
                }
                onSaveStudyVocab={handleSaveStudyVocab}
                onPinTestVocab={handlePinTestVocab}
              />
            )}
          </div>

          {/* Right Rail: Live Lesson Vocabulary / Pinned Queue */}
          <aside className="lg:col-span-4">
            <div className="sticky top-[84px] rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h2 className="text-sm font-bold text-zinc-900">
                  {mode === "TEST"
                    ? `${t.workspace.silentlyPinned} (${vocabs.length})`
                    : `${t.workspace.lessonVocab} (${vocabs.length})`}
                </h2>
                {preHighlights.length > 0 && mode === "STUDY" && (
                  <Badge variant="default" className="text-[10px]">
                    {preHighlights.length} AI Pre-highlights
                  </Badge>
                )}
              </div>

              {vocabs.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500 leading-relaxed">
                  {mode === "TEST"
                    ? t.workspace.emptyTestSidebar
                    : t.workspace.emptyStudySidebar}
                </div>
              ) : (
                <ul className="mt-3 max-h-[62vh] space-y-2.5 overflow-y-auto pr-1">
                  {vocabs.map((v) => (
                    <li
                      key={v.id}
                      className={cn(
                        "rounded-xl border p-3 text-xs transition-colors",
                        !v.isEnriched
                          ? "border-amber-200 bg-amber-50/60"
                          : "border-zinc-200/80 bg-zinc-50/70"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-zinc-950">
                            {v.term}
                          </span>
                          {mode === "STUDY" && v.ipa && (
                            <span className="ml-1.5 font-mono text-[11px] text-zinc-500">
                              {v.ipa}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveVocab(v.id)}
                          className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                          title={t.common.delete}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* STRICT TEST MODE ISOLATION: never reveal meanings while Test Mode is active */}
                      {mode === "TEST" ? (
                        <p className="mt-1 text-[11px] italic text-amber-800/80">
                          {t.workspace.hiddenInTestMode}
                        </p>
                      ) : v.meaningVi ? (
                        <p className="mt-1 font-medium text-indigo-950">
                          {v.meaningVi}
                        </p>
                      ) : (
                        <p className="mt-1 italic text-amber-700">
                          {t.workspace.pinnedPendingEnrich}
                        </p>
                      )}

                      <p className="mt-1.5 line-clamp-2 text-[11px] text-zinc-500">
                        &ldquo;{v.contextSentence}&rdquo;
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {vocabs.length > 0 && (
                <Button
                  className="mt-4 w-full"
                  size="sm"
                  onClick={handleCompleteLesson}
                  disabled={completing}
                >
                  {completing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t.workspace.finishOpenTable}
                </Button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Subtle Floating Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
