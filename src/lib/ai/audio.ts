import {
  alignTranscriptWithAsrWords,
  estimateAudioDurationSec,
  estimateSegmentsFromTranscript,
  type AsrWord,
} from "./audio-align";
import { isAiConfigured, isOpenRouterConfigured, transcribeAudioWithAi } from "./gemini";
import type { DiarizedTranscriptSegment } from "./schemas";

interface DeepgramUtterance {
  start: number;
  end: number;
  transcript: string;
  speaker?: number;
}

interface DeepgramWord {
  word: string;
  punctuated_word?: string;
  start: number;
  end: number;
  speaker?: number;
}

interface DeepgramResponse {
  metadata?: {
    duration?: number;
  };
  results?: {
    utterances?: DeepgramUtterance[];
    channels?: Array<{
      alternatives?: Array<{
        transcript?: string;
        words?: DeepgramWord[];
      }>;
    }>;
  };
}

export interface AudioProcessingResult {
  segments: DiarizedTranscriptSegment[];
  durationSec: number;
  rawTranscript: string;
  provider: "deepgram" | "openrouter" | "gemini" | "fallback";
}

function speakerLabelFromIndex(idx: number | undefined): string {
  if (idx === undefined || idx < 0) return "Speaker A";
  const letter = String.fromCharCode(65 + (idx % 26));
  return `Speaker ${letter}`;
}

async function callDeepgram(
  buffer: Buffer,
  mimeType: string
): Promise<{
  utterances: DiarizedTranscriptSegment[];
  words: AsrWord[];
  durationSec: number;
  transcript: string;
}> {
  const apiKey = process.env.DEEPGRAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("DEEPGRAM_API_KEY is not configured.");
  }

  const url =
    "https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&punctuate=true&diarize=true&utterances=true";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": mimeType || "audio/mpeg",
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Deepgram ASR failed (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const data = (await response.json()) as DeepgramResponse;
  const durationSec =
    data.metadata?.duration ?? estimateAudioDurationSec(buffer, mimeType);
  const alt = data.results?.channels?.[0]?.alternatives?.[0];
  const rawWords: AsrWord[] = (alt?.words ?? []).map((w) => ({
    word: w.punctuated_word || w.word,
    start: w.start,
    end: w.end,
    speaker: w.speaker,
  }));

  const utterances: DiarizedTranscriptSegment[] = (
    data.results?.utterances ?? []
  )
    .filter((u) => u.transcript.trim().length > 0)
    .map((u) => ({
      speaker: speakerLabelFromIndex(u.speaker),
      startTime: Number(u.start.toFixed(2)),
      endTime: Number(Math.max(u.end, u.start + 0.3).toFixed(2)),
      text: u.transcript.trim(),
    }));

  return {
    utterances,
    words: rawWords,
    durationSec: Number(durationSec.toFixed(2)),
    transcript: alt?.transcript ?? utterances.map((u) => u.text).join(" "),
  };
}

/**
 * Processes an uploaded Listening audio file:
 * - Audio Only: runs ASR + Speaker Diarization (Deepgram -> Gemini Audio fallback).
 * - Audio + Existing Transcript: runs Forced Alignment mapping timestamps onto the
 *   user's transcript using ASR word timestamps (or duration-proportional alignment
 *   when no cloud ASR key is configured).
 */
export async function processListeningAudio(params: {
  buffer: Buffer;
  mimeType: string;
  userTranscript?: string;
}): Promise<AudioProcessingResult> {
  const hasUserTranscript = Boolean(params.userTranscript?.trim());
  const estimatedDuration = estimateAudioDurationSec(
    params.buffer,
    params.mimeType
  );

  // 1. Deepgram primary path
  if (process.env.DEEPGRAM_API_KEY?.trim()) {
    const dg = await callDeepgram(params.buffer, params.mimeType);

    if (hasUserTranscript && params.userTranscript) {
      const aligned = alignTranscriptWithAsrWords(
        params.userTranscript,
        dg.words,
        dg.durationSec
      );
      return {
        segments: aligned,
        durationSec: dg.durationSec,
        rawTranscript: params.userTranscript.trim(),
        provider: "deepgram",
      };
    }

    const segments =
      dg.utterances.length > 0
        ? dg.utterances
        : estimateSegmentsFromTranscript(dg.transcript, dg.durationSec);

    return {
      segments,
      durationSec: dg.durationSec,
      rawTranscript: segments.map((s) => `${s.speaker}: ${s.text}`).join("\n"),
      provider: "deepgram",
    };
  }

  // 2. OpenRouter / Gemini Audio fallback path
  if (isAiConfigured()) {
    const aiProvider = isOpenRouterConfigured() ? "openrouter" : "gemini";
    if (hasUserTranscript && params.userTranscript) {
      try {
        const aiSegs = await transcribeAudioWithAi(
          params.buffer,
          params.mimeType
        );
        const approxWords: AsrWord[] = [];
        for (const seg of aiSegs) {
          const tokens = seg.text.split(/\s+/).filter(Boolean);
          const span = Math.max(seg.endTime - seg.startTime, 0.5);
          tokens.forEach((word, i) => {
            const start = seg.startTime + (span * i) / tokens.length;
            const end = seg.startTime + (span * (i + 1)) / tokens.length;
            approxWords.push({ word, start, end, speaker: seg.speaker });
          });
        }
        const maxEnd = Math.max(
          estimatedDuration,
          ...aiSegs.map((s) => s.endTime)
        );
        const aligned = alignTranscriptWithAsrWords(
          params.userTranscript,
          approxWords,
          maxEnd
        );
        return {
          segments: aligned,
          durationSec: Number(maxEnd.toFixed(2)),
          rawTranscript: params.userTranscript.trim(),
          provider: aiProvider,
        };
      } catch {
        // Fall through to proportional alignment below
      }
    } else {
      const segments = await transcribeAudioWithAi(
        params.buffer,
        params.mimeType
      );
      const maxEnd = Math.max(
        estimatedDuration,
        ...segments.map((s) => s.endTime)
      );
      return {
        segments,
        durationSec: Number(maxEnd.toFixed(2)),
        rawTranscript: segments
          .map((s) => `${s.speaker}: ${s.text}`)
          .join("\n"),
        provider: aiProvider,
      };
    }
  }

  // 3. Offline / dev fallback when neither DEEPGRAM_API_KEY nor OPENROUTER_API_KEY is set
  if (hasUserTranscript && params.userTranscript) {
    const segments = estimateSegmentsFromTranscript(
      params.userTranscript,
      estimatedDuration
    );
    return {
      segments,
      durationSec: estimatedDuration,
      rawTranscript: params.userTranscript.trim(),
      provider: "fallback",
    };
  }

  throw new Error(
    "Audio-only transcription requires DEEPGRAM_API_KEY or OPENROUTER_API_KEY in .env. Alternatively, paste a transcript alongside the audio file."
  );
}
