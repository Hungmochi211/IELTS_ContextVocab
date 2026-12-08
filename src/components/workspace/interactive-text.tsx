"use client";

import {
  useState,
  useRef,
  useMemo,
  useEffect,
  useLayoutEffect,
  useCallback,
} from "react";
import {
  BookmarkPlus,
  Check,
  Loader2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import {
  extractContextSentence,
  snapSelectionToWordBoundaries,
  tokenizeParagraph,
} from "@/lib/text/tokenizer";
import { speakEnglishTerm } from "@/lib/speech";
import { cn, normalizeTerm } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/i18n/locale-provider";
import type { PreHighlightEntry, VocabItem, WorkspaceMode } from "./types";

interface QuickLookupData {
  found: boolean;
  word: string;
  matchedLemma?: string;
  ipa?: string | null;
  pos?: string | null;
  meaningVi?: string;
  latencyMs?: number;
}

interface ContextLookupData {
  term: string;
  ipa: string;
  pos: string;
  meaningVi: string;
  synonyms: string[];
  topic: string;
  exampleSentence: string;
  cached?: boolean;
  source?: string;
}

// Client-side Tier-1 lookup cache across paragraphs/segments for 0ms repeat hovers
const quickCache = new Map<string, QuickLookupData>();

interface InteractiveTextProps {
  text: string;
  mode: WorkspaceMode;
  savedVocabs: VocabItem[];
  preHighlights?: PreHighlightEntry[];
  className?: string;
  onSaveStudyVocab: (payload: {
    term: string;
    contextSentence: string;
    ipa?: string | null;
    pos?: string | null;
    meaningVi?: string | null;
    synonyms?: string[];
    topic?: string | null;
    exampleSentence?: string | null;
    isEnriched: boolean;
  }) => Promise<void>;
  onPinTestVocab: (payload: {
    term: string;
    contextSentence: string;
  }) => Promise<void>;
}

export function InteractiveText({
  text,
  mode,
  savedVocabs,
  preHighlights = [],
  className,
  onSaveStudyVocab,
  onPinTestVocab,
}: InteractiveTextProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hoverTipRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [hoverTip, setHoverTip] = useState<{
    word: string;
    contextSentence: string;
    anchor: { top: number; bottom: number; left: number; width: number };
    loading: boolean;
    data: QuickLookupData | null;
  } | null>(null);

  const [hoverPos, setHoverPos] = useState<{ top: number; left: number } | null>(
    null
  );

  const [contextPopover, setContextPopover] = useState<{
    term: string;
    contextSentence: string;
    anchor: { top: number; bottom: number; left: number; width: number };
    loading: boolean;
    data: ContextLookupData | null;
    error: string | null;
    saving: boolean;
    saved: boolean;
  } | null>(null);

  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
  } | null>(null);

  // Immediately clear any tooltips/popovers when switching to Test Mode (strict isolation)
  useEffect(() => {
    if (mode === "TEST") {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (closeHoverTimerRef.current) clearTimeout(closeHoverTimerRef.current);
      setHoverTip(null);
      setContextPopover(null);
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (closeHoverTimerRef.current) clearTimeout(closeHoverTimerRef.current);
    };
  }, []);

  const tokens = useMemo(() => tokenizeParagraph(text), [text]);

  // Build highlighted word sets for saved, pinned, and pre-highlighted terms
  const { savedWordSet, pinnedWordSet, preHighlightMap } = useMemo(() => {
    const saved = new Set<string>();
    const pinned = new Set<string>();
    for (const v of savedVocabs) {
      const words = normalizeTerm(v.term).split(" ").filter(Boolean);
      for (const w of words) {
        if (v.isEnriched) saved.add(w);
        else pinned.add(w);
      }
    }
    const preMap = new Map<string, PreHighlightEntry>();
    for (const p of preHighlights) {
      const words = normalizeTerm(p.term).split(" ").filter(Boolean);
      for (const w of words) {
        if (!preMap.has(w)) preMap.set(w, p);
      }
    }
    return { savedWordSet: saved, pinnedWordSet: pinned, preHighlightMap: preMap };
  }, [savedVocabs, preHighlights]);

  const extractAnchor = (rect: DOMRect) => ({
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    width: rect.width,
  });

  const computeViewportPosition = useCallback(
    (
      anchor: { top: number; bottom: number; left: number; width: number },
      boxW: number,
      boxH: number
    ) => {
      const margin = 16;
      const gap = 10;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let top: number;
      if (anchor.bottom + gap + boxH <= vh - margin) {
        top = anchor.bottom + gap;
      } else if (anchor.top - gap - boxH >= margin) {
        top = anchor.top - gap - boxH;
      } else {
        top = Math.max(margin, vh - boxH - margin);
      }

      const centeredLeft = anchor.left + anchor.width / 2 - boxW / 2;
      const left = Math.max(margin, Math.min(centeredLeft, vw - boxW - margin));

      return { top, left };
    },
    []
  );

  // Measure actual rendered height/width of Tier-2 popover so footer Save button is NEVER clipped
  useLayoutEffect(() => {
    if (!contextPopover) {
      setPopoverPos(null);
      return;
    }
    const update = () => {
      const el = popoverRef.current;
      const w = el?.offsetWidth || 385;
      const h = el?.offsetHeight || 260;
      setPopoverPos(computeViewportPosition(contextPopover.anchor, w, h));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [
    contextPopover,
    computeViewportPosition,
  ]);

  // Measure Tier-1 hover tooltip so it never clips off bottom/sides either
  useLayoutEffect(() => {
    if (!hoverTip) {
      setHoverPos(null);
      return;
    }
    const el = hoverTipRef.current;
    const w = el?.offsetWidth || 288;
    const h = el?.offsetHeight || 160;
    setHoverPos(computeViewportPosition(hoverTip.anchor, w, h));
  }, [hoverTip, computeViewportPosition]);

  // Close Tier-2 popover on Escape or clicking outside
  useEffect(() => {
    if (!contextPopover) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextPopover(null);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setContextPopover(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [contextPopover]);

  const openContextLookup = useCallback(
    async (
      term: string,
      contextSentence: string,
      anchorRect: DOMRect
    ) => {
      if (mode !== "STUDY") return;
      setHoverTip(null);
      setContextPopover({
        term,
        contextSentence,
        anchor: extractAnchor(anchorRect),
        loading: true,
        data: null,
        error: null,
        saving: false,
        saved: false,
      });

      // Check pre-highlighted data first to feel instantaneous
      const preMatch = preHighlights.find(
        (p) => normalizeTerm(p.term) === normalizeTerm(term)
      );
      if (preMatch) {
        setContextPopover((prev) =>
          prev
            ? {
                ...prev,
                loading: false,
                data: {
                  term,
                  ipa: preMatch.ipa,
                  pos: preMatch.pos,
                  meaningVi: preMatch.meaningVi,
                  synonyms: preMatch.synonyms,
                  topic: preMatch.topic,
                  exampleSentence: preMatch.exampleSentence,
                  cached: true,
                  source: "pre-highlight",
                },
              }
            : null
        );
        return;
      }

      try {
        const res = await fetch("/api/lookup/context", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ term, contextSentence }),
        });
        const data = await res.json();
        if (!res.ok) {
          setContextPopover((prev) =>
            prev
              ? {
                  ...prev,
                  loading: false,
                  error: data.error || "Contextual lookup failed.",
                }
              : null
          );
          return;
        }
        setContextPopover((prev) =>
          prev
            ? {
                ...prev,
                loading: false,
                data,
              }
            : null
        );
      } catch {
        setContextPopover((prev) =>
          prev
            ? {
                ...prev,
                loading: false,
                error: "Network error during contextual lookup.",
              }
            : null
        );
      }
    },
    [mode, preHighlights]
  );

  function handleWordMouseEnter(
    e: React.MouseEvent<HTMLSpanElement>,
    cleanWord: string,
    startOffset: number
  ) {
    // STRICT RULE: Never fetch or display tooltips in Test Mode
    if (mode !== "STUDY" || !cleanWord || cleanWord.length < 2) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;

    if (closeHoverTimerRef.current) clearTimeout(closeHoverTimerRef.current);
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);

    const targetRect = e.currentTarget.getBoundingClientRect();
    const contextSentence = extractContextSentence(text, startOffset, cleanWord);

    hoverTimerRef.current = setTimeout(async () => {
      const anchor = extractAnchor(targetRect);
      const cached = quickCache.get(cleanWord);
      if (cached) {
        setHoverTip({
          word: cleanWord,
          contextSentence,
          anchor,
          loading: false,
          data: cached,
        });
        return;
      }

      setHoverTip({
        word: cleanWord,
        contextSentence,
        anchor,
        loading: true,
        data: null,
      });

      try {
        const res = await fetch(
          `/api/lookup/quick?word=${encodeURIComponent(cleanWord)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as QuickLookupData;
        quickCache.set(cleanWord, data);
        setHoverTip((prev) =>
          prev && prev.word === cleanWord
            ? { ...prev, loading: false, data }
            : prev
        );
      } catch {
        setHoverTip(null);
      }
    }, 90);
  }

  function handleWordMouseLeave() {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    closeHoverTimerRef.current = setTimeout(() => {
      setHoverTip(null);
    }, 180);
  }

  async function handleWordClick(
    e: React.MouseEvent<HTMLSpanElement>,
    rawWord: string,
    startOffset: number
  ) {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
      // Let container mouseUp handle multi-word selection
      return;
    }

    const clean = rawWord.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "").trim();
    if (!clean) return;
    const contextSentence = extractContextSentence(text, startOffset, clean);

    if (mode === "TEST") {
      e.stopPropagation();
      await onPinTestVocab({ term: clean, contextSentence });
      return;
    }

    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    await openContextLookup(clean, contextSentence, rect);
  }

  async function handleContainerMouseUp() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !containerRef.current) return;

    const selectedRaw = sel.toString();
    if (!selectedRaw.trim()) return;

    const range = sel.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) return;

    // Compute exact character offsets within `text` using rendered text before range
    const preRange = document.createRange();
    preRange.selectNodeContents(containerRef.current);
    preRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = preRange.toString().length;
    const endOffset = startOffset + selectedRaw.length;

    const snapped = snapSelectionToWordBoundaries(text, startOffset, endOffset);
    if (!snapped.term || snapped.term.length > 140) return;

    const contextSentence = extractContextSentence(
      text,
      snapped.start,
      snapped.term
    );
    const rect = range.getBoundingClientRect();

    sel.removeAllRanges();

    if (mode === "TEST") {
      await onPinTestVocab({ term: snapped.term, contextSentence });
      return;
    }

    await openContextLookup(snapped.term, contextSentence, rect);
  }

  async function handleSaveFromHover() {
    if (!hoverTip) return;
    await onSaveStudyVocab({
      term: hoverTip.word,
      contextSentence: hoverTip.contextSentence,
      ipa: hoverTip.data?.ipa ?? null,
      pos: hoverTip.data?.pos ?? null,
      meaningVi: hoverTip.data?.meaningVi ?? null,
      synonyms: [],
      topic: null,
      exampleSentence: null,
      isEnriched: Boolean(hoverTip.data?.found),
    });
    setHoverTip(null);
  }

  async function handleSaveFromContext() {
    if (!contextPopover) return;
    setContextPopover((prev) => (prev ? { ...prev, saving: true } : null));
    try {
      await onSaveStudyVocab({
        term: contextPopover.term,
        contextSentence: contextPopover.contextSentence,
        ipa: contextPopover.data?.ipa ?? null,
        pos: contextPopover.data?.pos ?? null,
        meaningVi: contextPopover.data?.meaningVi ?? null,
        synonyms: contextPopover.data?.synonyms ?? [],
        topic: contextPopover.data?.topic ?? null,
        exampleSentence: contextPopover.data?.exampleSentence ?? null,
        isEnriched: Boolean(contextPopover.data),
      });
      setContextPopover((prev) =>
        prev ? { ...prev, saving: false, saved: true } : null
      );
      setTimeout(() => setContextPopover(null), 650);
    } catch {
      setContextPopover((prev) =>
        prev
          ? { ...prev, saving: false, error: "Could not save vocabulary." }
          : null
      );
    }
  }

  return (
    <div className="relative">
      <div
        ref={containerRef}
        onMouseUp={handleContainerMouseUp}
        className={cn("select-text", className)}
      >
        {tokens.map((tok, i) => {
          if (!tok.isWord) {
            return <span key={i}>{tok.text}</span>;
          }

          const isSaved = savedWordSet.has(tok.cleanWord);
          const isPinned = pinnedWordSet.has(tok.cleanWord);
          const isPreHighlight =
            mode === "STUDY" && preHighlightMap.has(tok.cleanWord);

          return (
            <span
              key={i}
              data-word={tok.cleanWord}
              onMouseEnter={(e) =>
                handleWordMouseEnter(e, tok.cleanWord, tok.start)
              }
              onMouseLeave={handleWordMouseLeave}
              onClick={(e) => handleWordClick(e, tok.text, tok.start)}
              className={cn(
                "word-token cursor-pointer",
                mode === "STUDY" ? "word-token-study" : "word-token-test",
                isSaved && "word-token-saved",
                !isSaved && isPinned && "word-token-pinned",
                !isSaved && !isPinned && isPreHighlight && "word-token-prehighlight"
              )}
            >
              {tok.text}
            </span>
          );
        })}
      </div>

      {/* Tier-1 Instant Hover Tooltip (Study Mode ONLY) */}
      {mode === "STUDY" && hoverTip && !contextPopover && (
        <div
          ref={hoverTipRef}
          onMouseEnter={() => {
            if (closeHoverTimerRef.current)
              clearTimeout(closeHoverTimerRef.current);
          }}
          onMouseLeave={handleWordMouseLeave}
          style={{
            position: "fixed",
            top: hoverPos?.top ?? Math.max(16, hoverTip.anchor.bottom + 10),
            left: hoverPos?.left ?? Math.max(16, hoverTip.anchor.left),
            zIndex: 60,
          }}
          className="w-72 max-h-[calc(100vh-32px)] overflow-y-auto rounded-xl border border-indigo-200/90 bg-white p-3.5 shadow-xl ring-1 ring-black/5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-zinc-950">
                  {hoverTip.word}
                </span>
                {hoverTip.data?.pos && (
                  <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                    {hoverTip.data.pos}
                  </Badge>
                )}
              </div>
              {hoverTip.data?.ipa && (
                <p className="font-mono text-xs text-zinc-500">
                  {hoverTip.data.ipa}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => speakEnglishTerm(hoverTip.word)}
              className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-indigo-700 cursor-pointer"
              title="Pronounce"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 text-sm text-zinc-800">
            {hoverTip.loading ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t.workspace.lookingUp}
              </span>
            ) : hoverTip.data?.found ? (
              <p className="leading-snug">{hoverTip.data.meaningVi}</p>
            ) : (
              <p className="text-xs text-zinc-500">
                {t.workspace.notInQuickDict}
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
            <Button
              size="sm"
              variant="secondary"
              className="h-7 px-2.5 text-xs"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                void openContextLookup(
                  hoverTip.word,
                  hoverTip.contextSentence,
                  rect
                );
              }}
            >
              <Sparkles className="h-3 w-3 text-indigo-600" />
              {t.workspace.contextualAiBtn}
            </Button>
            {hoverTip.data?.found && (
              <Button
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={handleSaveFromHover}
              >
                <BookmarkPlus className="h-3 w-3" />
                {t.common.save}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Tier-2 Contextual AI Popover (Study Mode ONLY) */}
      {mode === "STUDY" && contextPopover && (
        <div
          ref={popoverRef}
          style={{
            position: "fixed",
            top: popoverPos?.top ?? Math.max(16, contextPopover.anchor.top),
            left: popoverPos?.left ?? Math.max(16, contextPopover.anchor.left),
            zIndex: 70,
          }}
          className="flex max-h-[calc(100vh-32px)] w-[385px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-indigo-200 bg-white p-4 shadow-2xl ring-1 ring-indigo-950/5"
        >
          <div className="flex shrink-0 items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-bold text-zinc-950">
                  {contextPopover.term}
                </h4>
                {contextPopover.data?.pos && (
                  <Badge variant="default">{contextPopover.data.pos}</Badge>
                )}
                {contextPopover.data?.topic && (
                  <Badge variant="secondary">{contextPopover.data.topic}</Badge>
                )}
              </div>
              {contextPopover.data?.ipa && (
                <p className="mt-0.5 font-mono text-xs text-zinc-500">
                  {contextPopover.data.ipa}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => speakEnglishTerm(contextPopover.term)}
                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-indigo-700 cursor-pointer"
                title="Pronounce"
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setContextPopover(null)}
                className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            {contextPopover.loading ? (
              <div className="flex items-center gap-2.5 py-6 text-sm text-indigo-700">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t.workspace.analyzingContext}
              </div>
            ) : contextPopover.error ? (
              <div className="my-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {contextPopover.error}
              </div>
            ) : contextPopover.data ? (
              <div className="mt-3 space-y-2.5 text-sm">
                <div className="rounded-lg bg-indigo-50/70 px-3 py-2 text-indigo-950 font-medium">
                  {contextPopover.data.meaningVi}
                </div>

                {contextPopover.data.synonyms.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      {t.workspace.ieltsParaphrases}
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {contextPopover.data.synonyms.map((syn) => (
                        <Badge key={syn} variant="outline" className="text-xs">
                          {syn}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.workspace.sourceContext}
                  </span>
                  <p className="mt-0.5 line-clamp-2 text-xs italic text-zinc-600">
                    &ldquo;{contextPopover.contextSentence}&rdquo;
                  </p>
                </div>

                {contextPopover.data.exampleSentence && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      {t.workspace.newExample}
                    </span>
                    <p className="mt-0.5 text-xs text-zinc-700">
                      {contextPopover.data.exampleSentence}
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <div className="mt-3 flex shrink-0 items-center justify-between gap-2 border-t border-zinc-100 pt-3">
            <span className="text-[11px] text-zinc-400">
              {contextPopover.data?.cached
                ? t.workspace.cachedInsight
                : contextPopover.data?.source === "fallback"
                  ? t.workspace.localFallback
                  : t.workspace.contextualAiBtn}
            </span>
            <Button
              size="sm"
              variant={contextPopover.saved ? "emerald" : "default"}
              disabled={contextPopover.loading || contextPopover.saving}
              onClick={handleSaveFromContext}
            >
              {contextPopover.saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : contextPopover.saved ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
              {contextPopover.saved ? t.common.saved : t.workspace.saveToLessonVocab}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
