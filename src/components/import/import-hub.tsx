"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  FileText,
  Headphones,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/primitives";
import { useI18n } from "@/components/i18n/locale-provider";

const SAMPLE_READING_TEXT = `**A** The rapid expansion of renewable energy grids has fundamentally altered global electricity markets. Whereas fossil fuels once dominated baseload generation without challenge, solar and wind farms now deliver power at unprecedented cost efficiency across diverse geographical regions.

**B** Nevertheless, integrating intermittent power sources poses intricate engineering challenges. Because solar output fluctuates dramatically depending on weather conditions, grid operators must implement sophisticated battery storage systems and flexible transmission infrastructure to maintain reliability.

**C** Policymakers who advocate a swift transition emphasize that subsidizing clean technology yields profound long-term dividends. Beyond mitigating greenhouse gas emissions, modernizing energy networks stimulates skilled employment and reduces vulnerability to volatile fuel imports.`;

const SAMPLE_LISTENING_TRANSCRIPT = `Interviewer: Welcome to Campus Science Weekly. Today we're joined by Dr. Helena Morris to discuss urban biodiversity. Thanks for coming in.
Dr. Morris: Thank you for having me. It's a topic that has gained remarkable momentum over the past decade.
Interviewer: Many listeners assume cities inevitably destroy natural habitats. Does empirical research support that view?
Dr. Morris: Surprisingly, not entirely. While concrete sprawl certainly erodes fragile ecosystems, well-designed green corridors and rooftop gardens can foster resilient pollinator populations.
Interviewer: So urban planners can actually mitigate biodiversity loss through smarter infrastructure?
Dr. Morris: Precisely. Incorporating native flora along commuter rail lines and preserving urban wetlands creates viable habitats right inside metropolitan hubs.`;

export function ImportHub() {
  const router = useRouter();
  const { t } = useI18n();

  // Tab 1: Reading Raw Text
  const [textTitle, setTextTitle] = useState("");
  const [textTopic, setTextTopic] = useState("");
  const [textContent, setTextContent] = useState("");
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  // Tab 2: Reading Image OCR
  const [ocrFiles, setOcrFiles] = useState<File[]>([]);
  const [ocrTitle, setOcrTitle] = useState("");
  const [ocrTopic, setOcrTopic] = useState("");
  const [ocrMarkdown, setOcrMarkdown] = useState("");
  const [ocrImageUrls, setOcrImageUrls] = useState<string[]>([]);
  const [ocrColumns, setOcrColumns] = useState<number | null>(null);
  const [ocrExtracting, setOcrExtracting] = useState(false);
  const [ocrSaving, setOcrSaving] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);

  // Tab 3: Listening Audio +/- Transcript
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [listenTitle, setListenTitle] = useState("");
  const [listenTopic, setListenTopic] = useState("");
  const [listenTranscript, setListenTranscript] = useState("");
  const [listenUploading, setListenUploading] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const [processingLessonId, setProcessingLessonId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!processingLessonId) return;
    const poll = async () => {
      try {
        const res = await fetch(`/api/lessons/${processingLessonId}`);
        if (!res.ok) return;
        const data = await res.json();
        const status = data.lesson?.status as string | undefined;
        setProcessingStatus(status ?? "PROCESSING");
        if (status === "READY") {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          router.push(`/lessons/${processingLessonId}`);
        } else if (status === "FAILED") {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          setListenError(
            data.lesson?.errorMessage || "Audio processing failed."
          );
          setProcessingLessonId(null);
        }
      } catch {
        // Keep polling on transient network blip
      }
    };

    void poll();
    pollTimerRef.current = setInterval(() => void poll(), 1800);
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [processingLessonId, router]);

  async function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTextError(null);
    setTextLoading(true);
    try {
      const res = await fetch("/api/lessons/reading/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: textTitle,
          topic: textTopic || undefined,
          content: textContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTextError(data.error || "Failed to create Reading lesson.");
        return;
      }
      router.push(`/lessons/${data.lesson.id}`);
    } catch {
      setTextError("Network error while creating lesson.");
    } finally {
      setTextLoading(false);
    }
  }

  async function handleOcrExtract() {
    if (ocrFiles.length === 0) {
      setOcrError("Select at least one image first.");
      return;
    }
    setOcrError(null);
    setOcrExtracting(true);
    try {
      const fd = new FormData();
      ocrFiles.forEach((file) => fd.append("images", file));
      if (ocrTitle) fd.append("title", ocrTitle);
      if (ocrTopic) fd.append("topic", ocrTopic);

      const res = await fetch("/api/lessons/reading/ocr", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setOcrError(data.error || "OCR extraction failed.");
        return;
      }
      setOcrMarkdown(data.markdown || "");
      setOcrImageUrls(data.imageUrls || []);
      setOcrColumns(data.detectedColumns ?? 1);
      if (!ocrTitle && data.suggestedTitle) {
        setOcrTitle(data.suggestedTitle);
      }
    } catch {
      setOcrError("Network error during OCR extraction.");
    } finally {
      setOcrExtracting(false);
    }
  }

  async function handleOcrSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!ocrMarkdown.trim()) return;
    setOcrError(null);
    setOcrSaving(true);
    try {
      const res = await fetch("/api/lessons/reading/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: ocrTitle.trim() || "Imported Reading Passage (OCR)",
          topic: ocrTopic.trim() || undefined,
          content: ocrMarkdown,
          imageUrls: ocrImageUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOcrError(data.error || "Could not save extracted lesson.");
        return;
      }
      router.push(`/lessons/${data.lesson.id}`);
    } catch {
      setOcrError("Network error while saving lesson.");
    } finally {
      setOcrSaving(false);
    }
  }

  async function handleListeningSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!audioFile) {
      setListenError("Please select an audio file (.mp3, .wav, .m4a, .ogg).");
      return;
    }
    setListenError(null);
    setListenUploading(true);
    try {
      const fd = new FormData();
      fd.append("audio", audioFile);
      fd.append(
        "title",
        listenTitle.trim() || audioFile.name.replace(/\.[^.]+$/, "")
      );
      if (listenTopic.trim()) fd.append("topic", listenTopic.trim());
      if (listenTranscript.trim()) {
        fd.append("transcript", listenTranscript.trim());
      }

      const res = await fetch("/api/lessons/listening", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setListenError(data.error || "Failed to upload audio.");
        return;
      }

      setProcessingLessonId(data.lessonId);
      setProcessingStatus(data.status || "PROCESSING");
    } catch {
      setListenError("Network error while uploading audio.");
    } finally {
      setListenUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          {t.importHub.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {t.importHub.subtitle}
        </p>
      </div>

      <Tabs defaultValue="reading-text" className="w-full">
        <TabsList className="grid w-full max-w-2xl grid-cols-3">
          <TabsTrigger value="reading-text">
            <FileText className="h-4 w-4" />
            {t.importHub.tabReadingText}
          </TabsTrigger>
          <TabsTrigger value="reading-ocr">
            <ImageIcon className="h-4 w-4" />
            {t.importHub.tabReadingOcr}
          </TabsTrigger>
          <TabsTrigger value="listening">
            <Headphones className="h-4 w-4" />
            {t.importHub.tabListening}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: READING TEXT */}
        <TabsContent value="reading-text">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <BookOpen className="h-5 w-5 text-indigo-700" />
                    {t.importHub.pasteTitle}
                  </CardTitle>
                  <CardDescription>
                    {t.importHub.pasteDesc}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTextTitle("Renewable Energy Grid Integration (Band 8.0)");
                    setTextTopic("Environment");
                    setTextContent(SAMPLE_READING_TEXT);
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  {t.importHub.loadSamplePassage}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTextSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.importHub.lessonTitle}
                    </label>
                    <Input
                      placeholder="e.g., Cambridge 18 Test 2 — Passage 1: Stonehenge"
                      value={textTitle}
                      onChange={(e) => setTextTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.importHub.topicOptional}
                    </label>
                    <Input
                      placeholder="Environment, History, Tech..."
                      value={textTopic}
                      onChange={(e) => setTextTopic(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">
                    {t.importHub.passageContent}
                  </label>
                  <Textarea
                    rows={12}
                    placeholder={t.importHub.passagePlaceholder}
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    required
                    className="font-serif text-base leading-relaxed"
                  />
                </div>

                {textError && (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {textError}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" size="lg" disabled={textLoading}>
                    {textLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t.importHub.createReadingBtn}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: READING OCR */}
        <TabsContent value="reading-ocr">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ImageIcon className="h-5 w-5 text-indigo-700" />
                {t.importHub.ocrTitle}
              </CardTitle>
              <CardDescription>
                {t.importHub.ocrDesc}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">
                    {t.importHub.lessonTitle}
                  </label>
                  <Input
                    placeholder="Auto-suggested / Tự gợi ý từ bài đọc"
                    value={ocrTitle}
                    onChange={(e) => setOcrTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">
                    {t.importHub.topicOptional}
                  </label>
                  <Input
                    placeholder="e.g., Science"
                    value={ocrTopic}
                    onChange={(e) => setOcrTopic(e.target.value)}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/70 px-6 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30">
                <Upload className="h-8 w-8 text-indigo-600" />
                <span className="mt-2 text-sm font-semibold text-zinc-800">
                  {t.importHub.chooseImages}
                </span>
                <span className="mt-1 text-xs text-zinc-500">
                  {t.importHub.imagesHint}
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const selected = Array.from(e.target.files ?? []);
                    setOcrFiles((prev) => [...prev, ...selected].slice(0, 8));
                  }}
                />
              </label>

              {ocrFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                    <span>{t.importHub.selectedImages} ({ocrFiles.length})</span>
                    <button
                      type="button"
                      onClick={() => setOcrFiles([])}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      {t.importHub.clearAll}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ocrFiles.map((file, idx) => (
                      <div
                        key={`${file.name}-${idx}`}
                        className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                        <span className="max-w-[180px] truncate font-medium">
                          {file.name}
                        </span>
                        <span className="text-zinc-400">
                          ({(file.size / 1024 / 1024).toFixed(1)} MB)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOcrFiles((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    onClick={handleOcrExtract}
                    disabled={ocrExtracting}
                  >
                    {ocrExtracting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {ocrExtracting
                      ? t.importHub.extractingBtn
                      : t.importHub.extractPreviewBtn}
                  </Button>
                </div>
              )}

              {ocrError && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {ocrError}
                </div>
              )}

              {ocrMarkdown && (
                <form
                  onSubmit={handleOcrSaveLesson}
                  className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {t.importHub.extractedPreviewTitle}
                    </div>
                    {ocrColumns && (
                      <Badge variant="emerald">
                        {ocrColumns} {t.importHub.columnsDetected}
                      </Badge>
                    )}
                  </div>
                  <Textarea
                    rows={10}
                    value={ocrMarkdown}
                    onChange={(e) => setOcrMarkdown(e.target.value)}
                    className="bg-white font-serif text-base leading-relaxed"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" disabled={ocrSaving}>
                      {ocrSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                      {t.importHub.saveOpenReadingBtn}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: LISTENING AUDIO +/- TRANSCRIPT */}
        <TabsContent value="listening">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Headphones className="h-5 w-5 text-sky-700" />
                    {t.importHub.listeningTitle}
                  </CardTitle>
                  <CardDescription>
                    {t.importHub.listeningDesc}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setListenTitle(
                      "Campus Science Weekly — Urban Biodiversity (Section 3)"
                    );
                    setListenTopic("Environment");
                    setListenTranscript(SAMPLE_LISTENING_TRANSCRIPT);
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                  {t.importHub.fillSampleTranscript}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {processingLessonId ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50/50 py-12 text-center">
                  <Loader2 className="h-9 w-9 animate-spin text-indigo-700" />
                  <h3 className="mt-4 text-base font-semibold text-indigo-950">
                    {t.importHub.processingTitle} ({processingStatus})
                  </h3>
                  <p className="mt-1 max-w-md text-sm text-indigo-800/80">
                    {t.importHub.processingDesc}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleListeningSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-sm font-medium text-zinc-700">
                        {t.importHub.lessonTitle}
                      </label>
                      <Input
                        placeholder="e.g., Cambridge 17 Test 4 — Section 3 Discussion"
                        value={listenTitle}
                        onChange={(e) => setListenTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-zinc-700">
                        {t.importHub.topicOptional}
                      </label>
                      <Input
                        placeholder="Education, Environment..."
                        value={listenTopic}
                        onChange={(e) => setListenTopic(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.importHub.audioFileLabel}
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/70 px-5 py-5 transition-colors hover:border-sky-400 hover:bg-sky-50/30">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                          <Headphones className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-zinc-800">
                            {audioFile
                              ? audioFile.name
                              : t.importHub.selectAudioPrompt}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {audioFile
                              ? `${(audioFile.size / 1024 / 1024).toFixed(2)} ${t.importHub.readyForUpload}`
                              : t.importHub.audioHint}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{t.importHub.browse}</Badge>
                      <input
                        type="file"
                        accept=".mp3,.wav,.m4a,.ogg,audio/mpeg,audio/wav,audio/mp4,audio/ogg"
                        className="hidden"
                        onChange={(e) =>
                          setAudioFile(e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.importHub.transcriptOptionalLabel}
                    </label>
                    <Textarea
                      rows={8}
                      placeholder={t.importHub.transcriptPlaceholder}
                      value={listenTranscript}
                      onChange={(e) => setListenTranscript(e.target.value)}
                    />
                  </div>

                  {listenError && (
                    <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {listenError}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="lg"
                      disabled={listenUploading || !audioFile}
                    >
                      {listenUploading && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {listenTranscript.trim()
                        ? t.importHub.uploadAlignBtn
                        : t.importHub.uploadTranscribeBtn}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
