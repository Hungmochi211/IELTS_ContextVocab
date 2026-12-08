"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  BrainCircuit,
  Download,
  FolderKanban,
  FolderPlus,
  Headphones,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { speakEnglishTerm } from "@/lib/speech";
import { cn, escapeRegex } from "@/lib/utils";
import { useI18n } from "@/components/i18n/locale-provider";

interface VaultDeck {
  id: string;
  name: string;
  description: string | null;
  _count: { vocabs: number };
}

interface VaultVocab {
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
  deckId: string | null;
  lessonId: string | null;
  nextReviewAt: string;
  deck: { id: string; name: string } | null;
  lesson: { id: string; title: string; skill: "READING" | "LISTENING" } | null;
}

interface VocabVaultProps {
  initialDecks: VaultDeck[];
  initialVocabs: VaultVocab[];
  initialDeckId?: string;
  dueCount: number;
}

export function VocabVault({
  initialDecks,
  initialVocabs,
  initialDeckId,
  dueCount,
}: VocabVaultProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [decks, setDecks] = useState<VaultDeck[]>(initialDecks);
  const [vocabs, setVocabs] = useState<VaultVocab[]>(initialVocabs);
  const [loading, setLoading] = useState(false);

  // Filters
  const [deckId, setDeckId] = useState<string>(initialDeckId ?? "");
  const [topic, setTopic] = useState<string>("");
  const [skill, setSkill] = useState<string>("");
  const [mastery, setMastery] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Selection & bulk actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeckId, setBulkDeckId] = useState<string>("");
  const [newDeckName, setNewDeckName] = useState("");
  const [creatingDeck, setCreatingDeck] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);

  const uniqueTopics = useMemo(() => {
    const set = new Set<string>();
    for (const v of initialVocabs) {
      if (v.topic) set.add(v.topic);
    }
    for (const v of vocabs) {
      if (v.topic) set.add(v.topic);
    }
    return Array.from(set).sort();
  }, [initialVocabs, vocabs]);

  const buildFilterQuery = useCallback(
    (extra?: Record<string, string>) => {
      const qs = new URLSearchParams();
      if (deckId) qs.set("deckId", deckId);
      if (topic) qs.set("topic", topic);
      if (skill) qs.set("skill", skill);
      if (mastery) qs.set("mastery", mastery);
      if (searchQuery.trim()) qs.set("q", searchQuery.trim());
      if (extra) {
        for (const [k, v] of Object.entries(extra)) qs.set(k, v);
      }
      return qs.toString();
    },
    [deckId, topic, skill, mastery, searchQuery]
  );

  const refreshVocabs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildFilterQuery();
      const res = await fetch(`/api/vocabs${qs ? `?${qs}` : ""}`);
      if (res.ok) {
        const data = await res.json();
        setVocabs(data.vocabs || []);
        setSelectedIds(new Set());
      }
    } finally {
      setLoading(false);
    }
  }, [buildFilterQuery]);

  const refreshDecks = useCallback(async () => {
    const res = await fetch("/api/decks");
    if (res.ok) {
      const data = await res.json();
      setDecks(data.decks || []);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshVocabs();
    }, 220);
    return () => clearTimeout(timer);
  }, [refreshVocabs]);

  async function handleCreateDeck(e: React.FormEvent) {
    e.preventDefault();
    if (!newDeckName.trim()) return;
    setCreatingDeck(true);
    try {
      const res = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDeckName.trim() }),
      });
      if (res.ok) {
        setNewDeckName("");
        await refreshDecks();
      }
    } finally {
      setCreatingDeck(false);
    }
  }

  async function handleDeleteDeck(id: string) {
    const res = await fetch(`/api/decks/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (deckId === id) setDeckId("");
      await Promise.all([refreshDecks(), refreshVocabs()]);
    }
  }

  async function handleBulkMove() {
    if (selectedIds.size === 0) return;
    const res = await fetch("/api/vocabs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vocabIds: Array.from(selectedIds),
        deckId: bulkDeckId || null,
      }),
    });
    if (res.ok) {
      await Promise.all([refreshDecks(), refreshVocabs()]);
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.size === 0) return;
    const res = await fetch("/api/vocabs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vocabIds: Array.from(selectedIds) }),
    });
    if (res.ok) {
      await Promise.all([refreshDecks(), refreshVocabs()]);
    }
  }

  async function handleDeleteSingle(id: string) {
    const res = await fetch(`/api/vocabs/${id}`, { method: "DELETE" });
    if (res.ok) {
      setVocabs((prev) => prev.filter((v) => v.id !== id));
      await refreshDecks();
    }
  }

  async function handlePracticeDeck() {
    setQuizLoading(true);
    try {
      const res = await fetch("/api/quizzes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deckId: deckId && deckId !== "UNASSIGNED" ? deckId : undefined,
          types: ["MCQ", "CLOZE", "PARAPHRASE"],
          count: Math.min(8, Math.max(vocabs.length, 3)),
        }),
      });
      const data = await res.json();
      if (res.ok && data.sessionId) {
        router.push(`/practice/${data.sessionId}`);
      }
    } finally {
      setQuizLoading(false);
    }
  }

  function toggleAll() {
    if (selectedIds.size === vocabs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(vocabs.map((v) => v.id)));
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Deck Sidebar */}
      <aside className="lg:col-span-3 space-y-4">
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
              <FolderKanban className="h-4 w-4 text-indigo-700" />
              {t.vault.yourDecks}
            </h2>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setDeckId("")}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer",
                deckId === ""
                  ? "bg-indigo-50 text-indigo-800"
                  : "text-zinc-700 hover:bg-zinc-100"
              )}
            >
              <span>{t.vault.allVocabulary}</span>
            </button>
            <button
              type="button"
              onClick={() => setDeckId("UNASSIGNED")}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer",
                deckId === "UNASSIGNED"
                  ? "bg-indigo-50 text-indigo-800"
                  : "text-zinc-700 hover:bg-zinc-100"
              )}
            >
              <span>{t.vault.unassigned}</span>
            </button>
            {decks.map((d) => (
              <div
                key={d.id}
                className={cn(
                  "group flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors",
                  deckId === d.id
                    ? "bg-indigo-50 font-semibold text-indigo-800"
                    : "text-zinc-700 hover:bg-zinc-100"
                )}
              >
                <button
                  type="button"
                  onClick={() => setDeckId(d.id)}
                  className="flex-1 truncate text-left cursor-pointer"
                >
                  {d.name}
                </button>
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-[11px]">
                    {d._count.vocabs}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => handleDeleteDeck(d.id)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-600 cursor-pointer"
                    title="Delete deck"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateDeck}
            className="flex items-center gap-1.5 border-t border-zinc-100 pt-3"
          >
            <Input
              placeholder={t.vault.newDeckPlaceholder}
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              className="h-8 text-xs"
            />
            <Button
              type="submit"
              size="icon"
              variant="secondary"
              className="h-8 w-8 shrink-0"
              disabled={creatingDeck || !newDeckName.trim()}
              title="Create Deck"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <BrainCircuit className="h-4 w-4 text-amber-700" />
            {t.vault.srsCardTitle}
          </div>
          <p className="text-xs text-amber-900/80">
            <strong>{dueCount}</strong> {t.vault.srsDueDesc}
          </p>
          <Button variant="amber" size="sm" className="w-full" asChild>
            <Link href={deckId && deckId !== "UNASSIGNED" ? `/review?deckId=${deckId}` : "/review"}>
              {t.vault.startDueReview}
            </Link>
          </Button>
        </div>
      </aside>

      {/* Main Vault Workspace */}
      <div className="lg:col-span-9 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              {t.vault.title}
            </h1>
            <p className="text-xs text-zinc-500">
              {t.vault.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/vocabs/export?${buildFilterQuery({ format: "csv" })}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </a>
            <a
              href={`/api/vocabs/export?${buildFilterQuery({ format: "xlsx" })}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Download className="h-3.5 w-3.5" />
              Excel (.xlsx)
            </a>
            <a
              href={`/api/vocabs/export?${buildFilterQuery({ format: "anki" })}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Download className="h-3.5 w-3.5" />
              Anki (.txt)
            </a>
            <Button
              size="sm"
              onClick={handlePracticeDeck}
              disabled={quizLoading || vocabs.length === 0}
            >
              {quizLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {t.vault.practiceQuizBtn}
            </Button>
          </div>
        </div>

        {/* Multi-filter Toolbar */}
        <div className="grid gap-2.5 rounded-2xl border border-zinc-200/90 bg-white p-3.5 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder={t.vault.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-9 text-xs"
            />
          </div>

          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs text-zinc-700"
          >
            <option value="">{t.vault.allTopics}</option>
            {uniqueTopics.map((tItem) => (
              <option key={tItem} value={tItem}>
                {tItem}
              </option>
            ))}
          </select>

          <select
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs text-zinc-700"
          >
            <option value="">{t.vault.allSkills}</option>
            <option value="READING">Reading</option>
            <option value="LISTENING">Listening</option>
          </select>

          <select
            value={mastery}
            onChange={(e) => setMastery(e.target.value)}
            className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs text-zinc-700"
          >
            <option value="">{t.vault.allMastery}</option>
            <option value="NEW">{t.vault.masteryNew}</option>
            <option value="LEARNING">{t.vault.masteryLearning}</option>
            <option value="MASTERED">{t.vault.masteryMastered}</option>
          </select>
        </div>

        {/* Bulk Action Strip */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
            <span className="font-semibold text-indigo-900">
              {selectedIds.size} {t.vault.selectedCount}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkDeckId}
                onChange={(e) => setBulkDeckId(e.target.value)}
                className="h-8 rounded-md border border-indigo-200 bg-white px-2 text-xs"
              >
                <option value="">{t.vault.removeFromDeck}</option>
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {t.vault.moveToPrefix} {d.name}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="default" onClick={handleBulkMove}>
                {t.vault.applyDeckBtn}
              </Button>
              <Button size="sm" variant="destructive" onClick={handleBulkDelete}>
                {t.vault.deleteSelectedBtn}
              </Button>
            </div>
          </div>
        )}

        {/* Vault Table */}
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
          {loading ? (
            <div className="flex items-center justify-center py-14 text-sm text-zinc-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t.vault.loadingVault}
            </div>
          ) : vocabs.length === 0 ? (
            <div className="py-14 text-center text-sm text-zinc-500">
              {t.vault.emptyVault}
            </div>
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={
                        vocabs.length > 0 && selectedIds.size === vocabs.length
                      }
                      onChange={toggleAll}
                    />
                  </th>
                  <th className="px-3 py-3">{t.vault.colTerm}</th>
                  <th className="px-3 py-3">{t.vault.colMeaning}</th>
                  <th className="px-3 py-3">{t.vault.colSourceContext}</th>
                  <th className="px-3 py-3">{t.vault.colTagsMastery}</th>
                  <th className="px-3 py-3 text-right">{t.vault.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {vocabs.map((v) => {
                  const checked = selectedIds.has(v.id);
                  return (
                    <tr
                      key={v.id}
                      className={cn(
                        "align-top hover:bg-zinc-50/70",
                        checked && "bg-indigo-50/30"
                      )}
                    >
                      <td className="px-3 py-3.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setSelectedIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(v.id)) next.delete(v.id);
                              else next.add(v.id);
                              return next;
                            });
                          }}
                        />
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-zinc-950">
                            {v.term}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakEnglishTerm(v.term)}
                            className="rounded p-0.5 text-zinc-400 hover:text-indigo-700 cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                          {v.ipa && <span className="font-mono">{v.ipa}</span>}
                          {v.pos && (
                            <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                              {v.pos}
                            </Badge>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 max-w-[200px]">
                        <p className="font-medium text-zinc-900">
                          {v.meaningVi || "—"}
                        </p>
                        {v.synonyms.length > 0 && (
                          <p className="mt-1 text-[11px] text-zinc-500">
                            ≈ {v.synonyms.join(", ")}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-3.5 max-w-[280px] text-xs leading-relaxed text-zinc-600">
                        <p>
                          {v.contextSentence
                            .split(new RegExp(`(${escapeRegex(v.term)})`, "gi"))
                            .map((part, i) =>
                              part.toLowerCase() === v.term.toLowerCase() ? (
                                <mark
                                  key={i}
                                  className="rounded bg-indigo-100 px-1 font-semibold text-indigo-950"
                                >
                                  {part}
                                </mark>
                              ) : (
                                <span key={i}>{part}</span>
                              )
                            )}
                        </p>
                        {v.lesson && (
                          <Link
                            href={`/lessons/${v.lesson.id}`}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline"
                          >
                            {v.lesson.skill === "READING" ? (
                              <BookOpen className="h-3 w-3" />
                            ) : (
                              <Headphones className="h-3 w-3" />
                            )}
                            {v.lesson.title}
                          </Link>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          <Badge
                            variant={
                              v.mastery === "MASTERED"
                                ? "emerald"
                                : v.mastery === "LEARNING"
                                  ? "amber"
                                  : "secondary"
                            }
                          >
                            {v.mastery}
                          </Badge>
                          {v.topic && (
                            <Badge variant="outline">{v.topic}</Badge>
                          )}
                          {v.deck && (
                            <Badge variant="sky">{v.deck.name}</Badge>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-zinc-400 hover:text-rose-600"
                          onClick={() => handleDeleteSingle(v.id)}
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
