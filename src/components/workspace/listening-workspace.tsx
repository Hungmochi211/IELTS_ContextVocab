"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Edit2,
  Pause,
  Play,
  Repeat,
  ScrollText,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { InteractiveText } from "./interactive-text";
import { cn, formatTime } from "@/lib/utils";
import { useI18n } from "@/components/i18n/locale-provider";
import type {
  PreHighlightEntry,
  TranscriptSegmentItem,
  VocabItem,
  WorkspaceMode,
} from "./types";

const SPEEDS = [0.75, 1.0, 1.25, 1.5] as const;

const SPEAKER_BADGE_COLORS = [
  "bg-indigo-100 text-indigo-800 border-indigo-200",
  "bg-emerald-100 text-emerald-800 border-emerald-200",
  "bg-amber-100 text-amber-800 border-amber-200",
  "bg-sky-100 text-sky-800 border-sky-200",
  "bg-rose-100 text-rose-800 border-rose-200",
];

interface ListeningWorkspaceProps {
  lessonId: string;
  audioUrl: string | null;
  durationSec: number | null;
  segments: TranscriptSegmentItem[];
  mode: WorkspaceMode;
  savedVocabs: VocabItem[];
  preHighlights: PreHighlightEntry[];
  onSegmentsChange: (next: TranscriptSegmentItem[]) => void;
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

export function ListeningWorkspace({
  lessonId,
  audioUrl,
  durationSec,
  segments,
  mode,
  savedVocabs,
  preHighlights,
  onSegmentsChange,
  onSaveStudyVocab,
  onPinTestVocab,
}: ListeningWorkspaceProps) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const segmentRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationSec ?? 0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [autoScroll, setAutoScroll] = useState(true);
  const [loopSegment, setLoopSegment] = useState(false);
  const [activeSegId, setActiveSegId] = useState<string | null>(
    segments[0]?.id ?? null
  );

  // Inline speaker rename
  const [renamingSpeaker, setRenamingSpeaker] = useState<string | null>(null);
  const [speakerDraft, setSpeakerDraft] = useState("");

  // Inline segment text edit
  const [editingSegId, setEditingSegId] = useState<string | null>(null);
  const [segTextDraft, setSegTextDraft] = useState("");

  // Assign stable color class per speaker name
  const speakerNames = Array.from(new Set(segments.map((s) => s.speaker)));
  const speakerColor = (name: string) => {
    const idx = Math.max(0, speakerNames.indexOf(name));
    return SPEAKER_BADGE_COLORS[idx % SPEAKER_BADGE_COLORS.length]!;
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  // Sync active segment & shadowing loop
  function handleTimeUpdate() {
    const audio = audioRef.current;
    if (!audio) return;
    const t = audio.currentTime;
    setCurrentTime(t);

    if (loopSegment && activeSegId) {
      const active = segments.find((s) => s.id === activeSegId);
      if (active && t >= active.endTime - 0.05) {
        audio.currentTime = active.startTime;
        return;
      }
    }

    const match = segments.find((s) => t >= s.startTime && t < s.endTime);
    if (match && match.id !== activeSegId) {
      setActiveSegId(match.id);
      if (autoScroll) {
        const node = segmentRefs.current.get(match.id);
        node?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }

  function seekToSegment(seg: TranscriptSegmentItem) {
    setActiveSegId(seg.id);
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seg.startTime;
    void audio.play().catch(() => {});
    setIsPlaying(true);
  }

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => {});
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }

  async function saveSpeakerRename(oldSpeaker: string) {
    const nextName = speakerDraft.trim();
    if (!nextName || nextName === oldSpeaker) {
      setRenamingSpeaker(null);
      return;
    }
    const res = await fetch(`/api/lessons/${lessonId}/segments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        renameSpeaker: { from: oldSpeaker, to: nextName },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      onSegmentsChange(data.segments);
    }
    setRenamingSpeaker(null);
  }

  async function saveSegmentText(segmentId: string) {
    const trimmed = segTextDraft.trim();
    if (!trimmed) {
      setEditingSegId(null);
      return;
    }
    const res = await fetch(`/api/lessons/${lessonId}/segments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segments: [{ id: segmentId, text: trimmed }],
      }),
    });
    if (res.ok) {
      const data = await res.json();
      onSegmentsChange(data.segments);
    }
    setEditingSegId(null);
  }

  return (
    <div className="space-y-4">
      {/* Sticky Language Reactor-Style Audio Control Deck */}
      <div className="sticky top-[68px] z-30 rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-sm backdrop-blur-md">
        {audioUrl ? (
          <audio
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={handleTimeUpdate}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
          />
        ) : null}

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              onClick={togglePlay}
              disabled={!audioUrl}
              className="h-10 w-10 shrink-0 rounded-full"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </Button>

            <div className="flex-1 space-y-1">
              <input
                type="range"
                min={0}
                max={Math.max(duration, 1)}
                step={0.1}
                value={Math.min(currentTime, Math.max(duration, 1))}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCurrentTime(val);
                  if (audioRef.current) audioRef.current.currentTime = val;
                }}
                className="w-full accent-indigo-700 cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] text-zinc-500">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
            <div className="flex items-center gap-1">
              <span className="mr-1 text-xs font-medium text-zinc-500">
                {t.workspace.speed}
              </span>
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaybackRate(spd)}
                  className={cn(
                    "rounded-md px-2 py-1 font-mono text-xs font-medium transition-colors cursor-pointer",
                    playbackRate === spd
                      ? "bg-indigo-700 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  )}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={loopSegment ? "amber" : "outline"}
                onClick={() => setLoopSegment((v) => !v)}
              >
                <Repeat className="h-3.5 w-3.5" />
                {t.workspace.loopSegment} {loopSegment ? "ON" : "OFF"}
              </Button>
              <Button
                size="sm"
                variant={autoScroll ? "secondary" : "outline"}
                onClick={() => setAutoScroll((v) => !v)}
              >
                <ScrollText className="h-3.5 w-3.5" />
                {t.workspace.autoScroll} {autoScroll ? "ON" : "OFF"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Synchronized Speaker-Diarized Transcript List */}
      <div className="space-y-3">
        {segments.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            No transcript segments available yet.
          </div>
        ) : (
          segments.map((seg) => {
            const isActive = seg.id === activeSegId;
            return (
              <div
                key={seg.id}
                ref={(el) => {
                  if (el) segmentRefs.current.set(seg.id, el);
                  else segmentRefs.current.delete(seg.id);
                }}
                className={cn(
                  "rounded-2xl border bg-white p-4 transition-all",
                  isActive
                    ? "border-indigo-400 bg-indigo-50/35 shadow-sm ring-1 ring-indigo-200"
                    : "border-zinc-200/90 hover:border-zinc-300"
                )}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => seekToSegment(seg)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold transition-colors cursor-pointer",
                        isActive
                          ? "bg-indigo-700 text-white"
                          : "bg-zinc-100 text-zinc-600 hover:bg-indigo-100 hover:text-indigo-800"
                      )}
                      title="Jump audio to this segment"
                    >
                      <Play className="h-3 w-3" />
                      {formatTime(seg.startTime)} – {formatTime(seg.endTime)}
                    </button>

                    {renamingSpeaker === seg.speaker ? (
                      <div className="flex items-center gap-1">
                        <Input
                          value={speakerDraft}
                          onChange={(e) => setSpeakerDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              void saveSpeakerRename(seg.speaker);
                            }
                          }}
                          className="h-7 w-36 text-xs"
                          autoFocus
                        />
                        <Button
                          size="icon"
                          variant="emerald"
                          className="h-7 w-7"
                          onClick={() => saveSpeakerRename(seg.speaker)}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => setRenamingSpeaker(null)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingSpeaker(seg.speaker);
                          setSpeakerDraft(seg.speaker);
                        }}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-opacity hover:opacity-80 cursor-pointer",
                          speakerColor(seg.speaker)
                        )}
                        title="Click to rename this speaker across all segments"
                      >
                        <UserRound className="h-3 w-3" />
                        {seg.speaker}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingSegId(seg.id);
                      setSegTextDraft(seg.text);
                    }}
                    className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                    title="Fix typo in transcript segment"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {editingSegId === seg.id ? (
                  <div className="space-y-2">
                    <Textarea
                      rows={3}
                      value={segTextDraft}
                      onChange={(e) => setSegTextDraft(e.target.value)}
                      className="text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingSegId(null)}
                      >
                        {t.common.cancel}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => saveSegmentText(seg.id)}
                      >
                        {t.workspace.saveSegment}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <InteractiveText
                    text={seg.text}
                    mode={mode}
                    savedVocabs={savedVocabs}
                    preHighlights={preHighlights}
                    className="text-base leading-relaxed text-zinc-800"
                    onSaveStudyVocab={onSaveStudyVocab}
                    onPinTestVocab={onPinTestVocab}
                  />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
