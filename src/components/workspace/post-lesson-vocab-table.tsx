"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Download,
  Edit3,
  FolderPlus,
  Loader2,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { speakEnglishTerm } from "@/lib/speech";
import { escapeRegex } from "@/lib/utils";
import { useI18n } from "@/components/i18n/locale-provider";
import type { DeckSummary, VocabItem } from "./types";

interface PostLessonVocabTableProps {
  lessonId: string;
  vocabs: VocabItem[];
  decks: DeckSummary[];
  onVocabsChange: (next: VocabItem[]) => void;
  onDecksChange: (next: DeckSummary[]) => void;
}

function HighlightedSentence({
  sentence,
  term,
}: {
  sentence: string;
  term: string;
}) {
  if (!term.trim()) return <span>{sentence}</span>;
  const parts = sentence.split(new RegExp(`(${escapeRegex(term.trim())})`, "gi"));
  return (
    <span>
      {parts.map((part, idx) =>
        part.toLowerCase() === term.trim().toLowerCase() ? (
          <mark
            key={idx}
            className="rounded bg-indigo-100 px-1 py-0.5 font-semibold text-indigo-950"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </span>
  );
}

export function PostLessonVocabTable({
  lessonId,
  vocabs,
  decks,
  onVocabsChange,
  onDecksChange,
}: PostLessonVocabTableProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    term: string;
    ipa: string;
    pos: string;
    meaningVi: string;
    synonymsText: string;
    topic: string;
    exampleSentence: string;
  } | null>(null);
  const [savingRow, setSavingRow] = useState(false);

  // Batch Deck assignment
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    decks[0]?.id ?? ""
  );
  const [newDeckName, setNewDeckName] = useState("");
  const [creatingDeck, setCreatingDeck] = useState(false);
  const [assigningDeck, setAssigningDeck] = useState(false);
  const [deckNotice, setDeckNotice] = useState<string | null>(null);

  // Quiz Launcher
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  function startEdit(v: VocabItem) {
    setEditingId(v.id);
    setDraft({
      term: v.term,
      ipa: v.ipa ?? "",
      pos: v.pos ?? "",
      meaningVi: v.meaningVi ?? "",
      synonymsText: v.synonyms.join(", "),
      topic: v.topic ?? "",
      exampleSentence: v.exampleSentence ?? "",
    });
  }

  async function saveEdit(vocabId: string) {
    if (!draft) return;
    setSavingRow(true);
    try {
      const synonyms = draft.synonymsText
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch(`/api/vocabs/${vocabId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: draft.term,
          ipa: draft.ipa || null,
          pos: draft.pos || null,
          meaningVi: draft.meaningVi || null,
          synonyms,
          topic: draft.topic || null,
          exampleSentence: draft.exampleSentence || null,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      onVocabsChange(
        vocabs.map((v) => (v.id === vocabId ? { ...v, ...data.vocab } : v))
      );
      setEditingId(null);
      setDraft(null);
    } finally {
      setSavingRow(false);
    }
  }

  async function removeRow(vocabId: string) {
    const res = await fetch(`/api/vocabs/${vocabId}`, { method: "DELETE" });
    if (res.ok) {
      onVocabsChange(vocabs.filter((v) => v.id !== vocabId));
    }
  }

  async function handleCreateDeck() {
    if (!newDeckName.trim()) return;
    setCreatingDeck(true);
    try {
      const res = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDeckName.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.deck) {
        onDecksChange([data.deck, ...decks]);
        setSelectedDeckId(data.deck.id);
        setNewDeckName("");
      }
    } finally {
      setCreatingDeck(false);
    }
  }

  async function handleAssignAllToDeck() {
    if (!selectedDeckId || vocabs.length === 0) return;
    setAssigningDeck(true);
    setDeckNotice(null);
    try {
      const res = await fetch("/api/vocabs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vocabIds: vocabs.map((v) => v.id),
          deckId: selectedDeckId,
        }),
      });
      if (res.ok) {
        const chosen = decks.find((d) => d.id === selectedDeckId) ?? null;
        onVocabsChange(
          vocabs.map((v) => ({
            ...v,
            deckId: selectedDeckId,
            deck: chosen ? { id: chosen.id, name: chosen.name } : null,
          }))
        );
        setDeckNotice(
          `Saved ${vocabs.length} vocabulary item(s) to deck "${chosen?.name ?? "Selected Deck"}".`
        );
      }
    } finally {
      setAssigningDeck(false);
    }
  }

  async function handleLaunchQuiz() {
    setQuizError(null);
    setQuizLoading(true);
    try {
      const res = await fetch("/api/quizzes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          types: ["MCQ", "CLOZE", "PARAPHRASE"],
          count: Math.min(8, Math.max(vocabs.length, 3)),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizError(data.error || "Could not generate quiz.");
        return;
      }
      router.push(`/practice/${data.sessionId}`);
    } catch {
      setQuizError("Network error while generating quiz.");
    } finally {
      setQuizLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Action Banner: Deck Assignment, Export, & Practice Launch */}
      <div className="flex flex-col gap-4 rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-zinc-950">
            {t.workspace.vocabTableTitle} ({vocabs.length})
          </h2>
          <p className="text-xs text-zinc-500">
            {t.workspace.vocabTableDesc}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <select
              value={selectedDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              className="h-9 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t.workspace.selectDeckPlaceholder}</option>
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              disabled={!selectedDeckId || assigningDeck || vocabs.length === 0}
              onClick={handleAssignAllToDeck}
            >
              {assigningDeck && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t.workspace.assignBatchDeck}
            </Button>

            <div className="flex items-center gap-1.5">
              <Input
                placeholder={t.workspace.newDeckPlaceholder}
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value)}
                className="h-9 w-40 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={!newDeckName.trim() || creatingDeck}
                onClick={handleCreateDeck}
              >
                <FolderPlus className="h-3.5 w-3.5" />
                {t.workspace.addDeckBtn}
              </Button>
            </div>
          </div>
          {deckNotice && (
            <p className="text-xs font-medium text-emerald-700">{deckNotice}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/vocabs/export?format=csv&lessonId=${lessonId}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
          <a
            href={`/api/vocabs/export?format=xlsx&lessonId=${lessonId}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            Excel
          </a>
          <a
            href={`/api/vocabs/export?format=anki&lessonId=${lessonId}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            Anki
          </a>
          <Button
            onClick={handleLaunchQuiz}
            disabled={quizLoading || vocabs.length === 0}
          >
            {quizLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {t.workspace.practiceDynamicQuiz}
          </Button>
        </div>
      </div>

      {quizError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {quizError}
        </div>
      )}

      {vocabs.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          {t.workspace.emptyVocabTable}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/90 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">{t.workspace.colTermIpa}</th>
                <th className="px-3 py-3">{t.workspace.colPos}</th>
                <th className="px-4 py-3">{t.workspace.colMeaningVi}</th>
                <th className="px-4 py-3">{t.workspace.colSourceSentence}</th>
                <th className="px-4 py-3">{t.workspace.colSynonyms}</th>
                <th className="px-3 py-3">{t.workspace.colTopic}</th>
                <th className="px-4 py-3">{t.workspace.colExample}</th>
                <th className="px-3 py-3 text-right">{t.workspace.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {vocabs.map((v) => {
                const isEditing = editingId === v.id && draft;
                return (
                  <tr
                    key={v.id}
                    className="align-top transition-colors hover:bg-zinc-50/60"
                  >
                    <td className="px-4 py-3.5">
                      {isEditing ? (
                        <div className="space-y-1.5">
                          <Input
                            value={draft.term}
                            onChange={(e) =>
                              setDraft({ ...draft, term: e.target.value })
                            }
                            className="h-8 text-xs font-semibold"
                          />
                          <Input
                            value={draft.ipa}
                            onChange={(e) =>
                              setDraft({ ...draft, ipa: e.target.value })
                            }
                            placeholder="/ipa/"
                            className="h-7 font-mono text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-zinc-950">
                              {v.term}
                            </span>
                            <button
                              type="button"
                              onClick={() => speakEnglishTerm(v.term)}
                              className="rounded p-1 text-zinc-400 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                              title="Pronounce"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {v.ipa && (
                            <span className="font-mono text-xs text-zinc-500">
                              {v.ipa}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3.5">
                      {isEditing ? (
                        <Input
                          value={draft.pos}
                          onChange={(e) =>
                            setDraft({ ...draft, pos: e.target.value })
                          }
                          className="h-8 w-24 text-xs"
                        />
                      ) : (
                        <Badge variant="default" className="text-[11px]">
                          {v.pos || "—"}
                        </Badge>
                      )}
                    </td>

                    <td className="px-4 py-3.5 max-w-[210px]">
                      {isEditing ? (
                        <Input
                          value={draft.meaningVi}
                          onChange={(e) =>
                            setDraft({ ...draft, meaningVi: e.target.value })
                          }
                          className="h-8 text-xs"
                        />
                      ) : (
                        <span className="font-medium text-zinc-900">
                          {v.meaningVi || (
                            <span className="italic text-zinc-400">
                              Pending enrichment
                            </span>
                          )}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 max-w-[270px] text-xs leading-relaxed text-zinc-700">
                      <HighlightedSentence
                        sentence={v.contextSentence}
                        term={v.term}
                      />
                    </td>

                    <td className="px-4 py-3.5 max-w-[180px]">
                      {isEditing ? (
                        <Input
                          value={draft.synonymsText}
                          onChange={(e) =>
                            setDraft({ ...draft, synonymsText: e.target.value })
                          }
                          placeholder="syn1, syn2"
                          className="h-8 text-xs"
                        />
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {v.synonyms.length > 0 ? (
                            v.synonyms.map((s) => (
                              <Badge
                                key={s}
                                variant="outline"
                                className="text-[11px]"
                              >
                                {s}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3.5">
                      {isEditing ? (
                        <Input
                          value={draft.topic}
                          onChange={(e) =>
                            setDraft({ ...draft, topic: e.target.value })
                          }
                          className="h-8 w-28 text-xs"
                        />
                      ) : (
                        <Badge variant="secondary" className="text-[11px]">
                          {v.topic || "General"}
                        </Badge>
                      )}
                    </td>

                    <td className="px-4 py-3.5 max-w-[240px] text-xs text-zinc-600">
                      {isEditing ? (
                        <Input
                          value={draft.exampleSentence}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              exampleSentence: e.target.value,
                            })
                          }
                          className="h-8 text-xs"
                        />
                      ) : (
                        v.exampleSentence || "—"
                      )}
                    </td>

                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="emerald"
                            className="h-7 w-7"
                            disabled={savingRow}
                            onClick={() => saveEdit(v.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingId(null);
                              setDraft(null);
                            }}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-zinc-500 hover:text-indigo-700"
                            onClick={() => startEdit(v)}
                            title="Edit row"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-zinc-400 hover:text-rose-600"
                            onClick={() => removeRow(v.id)}
                            title="Delete item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
