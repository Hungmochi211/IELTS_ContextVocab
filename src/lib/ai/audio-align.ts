import type { DiarizedTranscriptSegment } from "./schemas";

export interface AsrWord {
  word: string;
  start: number;
  end: number;
  speaker?: number | string;
}

export interface ParsedTurn {
  speaker: string;
  text: string;
}

function normalizeToken(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9']/g, "");
}

function tokenize(text: string): string[] {
  return text
    .split(/\s+/)
    .map(normalizeToken)
    .filter((w) => w.length > 0);
}

/**
 * Parses a user-supplied transcript into speaker turns.
 * Recognizes prefixes like "Interviewer: ...", "Speaker A: ...", "Dr. Jones: ...".
 * Falls back to splitting by paragraph / sentence groups under "Speaker A".
 */
export function parseTranscriptTurns(rawTranscript: string): ParsedTurn[] {
  const lines = rawTranscript
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const speakerPrefixRegex = /^([A-Za-z][A-Za-z0-9 ._-]{0,28}):\s+(.+)$/;
  const turns: ParsedTurn[] = [];
  let currentSpeaker = "Speaker A";
  let hasExplicitSpeakers = false;

  for (const line of lines) {
    const match = line.match(speakerPrefixRegex);
    if (match && match[1] && match[2]) {
      hasExplicitSpeakers = true;
      currentSpeaker = match[1].trim();
      turns.push({ speaker: currentSpeaker, text: match[2].trim() });
    } else if (hasExplicitSpeakers && turns.length > 0) {
      const prev = turns[turns.length - 1];
      if (prev) {
        prev.text = `${prev.text} ${line}`;
      }
    } else {
      // Split long unlabelled paragraphs into manageable 1-2 sentence segments
      const sentences = line
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (sentences.length <= 2) {
        turns.push({ speaker: currentSpeaker, text: line });
      } else {
        for (let i = 0; i < sentences.length; i += 2) {
          const chunk = sentences.slice(i, i + 2).join(" ");
          turns.push({ speaker: currentSpeaker, text: chunk });
        }
      }
    }
  }

  return turns;
}

/**
 * Forced alignment / ASR-to-transcript timestamp mapping:
 * Aligns user-supplied transcript turns onto ASR word timestamps using progressive
 * sliding-window anchor matching, with smooth duration interpolation for unmatched gaps.
 */
export function alignTranscriptWithAsrWords(
  rawTranscript: string,
  asrWords: AsrWord[],
  totalDurationSec?: number
): DiarizedTranscriptSegment[] {
  const turns = parseTranscriptTurns(rawTranscript);
  if (turns.length === 0) return [];

  const duration =
    totalDurationSec ??
    (asrWords.length > 0 ? asrWords[asrWords.length - 1]!.end : 0);

  if (asrWords.length === 0) {
    return estimateSegmentsFromTranscript(rawTranscript, Math.max(duration, turns.length * 5));
  }

  const normalizedAsr = asrWords.map((w) => ({
    token: normalizeToken(w.word),
    start: w.start,
    end: w.end,
  }));

  const rawBounds: Array<{ start: number | null; end: number | null; wordCount: number }> = [];
  let cursor = 0;

  for (const turn of turns) {
    const tokens = tokenize(turn.text);
    const wordCount = Math.max(tokens.length, 1);

    if (tokens.length === 0 || cursor >= normalizedAsr.length) {
      rawBounds.push({ start: null, end: null, wordCount });
      continue;
    }

    // Find best window start near cursor by matching first up to 3 tokens
    const probeLen = Math.min(3, tokens.length);
    const searchLimit = Math.min(
      normalizedAsr.length - 1,
      cursor + Math.max(40, tokens.length * 3)
    );

    let bestStartIdx = -1;
    let bestScore = 0;

    for (let i = cursor; i <= searchLimit; i++) {
      let score = 0;
      for (let p = 0; p < probeLen && i + p < normalizedAsr.length; p++) {
        if (normalizedAsr[i + p]?.token === tokens[p]) {
          score += 2;
        } else if (
          i + p + 1 < normalizedAsr.length &&
          normalizedAsr[i + p + 1]?.token === tokens[p]
        ) {
          score += 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestStartIdx = i;
        if (score >= probeLen * 2) break;
      }
    }

    if (bestStartIdx === -1) {
      rawBounds.push({ start: null, end: null, wordCount });
      continue;
    }

    const approxEndIdx = Math.min(
      normalizedAsr.length - 1,
      bestStartIdx + Math.max(tokens.length - 1, 0)
    );

    // Refine end index by matching last 1-2 tokens around approxEndIdx
    const tailToken = tokens[tokens.length - 1];
    let matchedEndIdx = approxEndIdx;
    const minEnd = Math.max(bestStartIdx, approxEndIdx - 5);
    const maxEnd = Math.min(normalizedAsr.length - 1, approxEndIdx + 6);
    for (let j = minEnd; j <= maxEnd; j++) {
      if (normalizedAsr[j]?.token === tailToken) {
        matchedEndIdx = j;
        break;
      }
    }

    const startTime = normalizedAsr[bestStartIdx]!.start;
    const endTime = Math.max(startTime + 0.3, normalizedAsr[matchedEndIdx]!.end);
    rawBounds.push({ start: startTime, end: endTime, wordCount });
    cursor = Math.min(normalizedAsr.length, matchedEndIdx + 1);
  }

  // Fill any unmatched segments smoothly using word-count proportional interpolation
  const finalDuration = Math.max(
    duration,
    ...rawBounds.map((b) => b.end ?? 0),
    turns.length * 2
  );

  const segments: DiarizedTranscriptSegment[] = [];
  let i = 0;
  while (i < turns.length) {
    const bound = rawBounds[i]!;
    if (bound.start !== null && bound.end !== null) {
      const prevEnd = segments.length > 0 ? segments[segments.length - 1]!.endTime : 0;
      const startTime = Math.max(prevEnd, Number(bound.start.toFixed(2)));
      const endTime = Math.max(startTime + 0.3, Number(bound.end.toFixed(2)));
      segments.push({
        speaker: turns[i]!.speaker,
        startTime,
        endTime,
        text: turns[i]!.text,
      });
      i++;
      continue;
    }

    // Find run of consecutive nulls
    let runEnd = i;
    let runWords = 0;
    while (runEnd < turns.length && rawBounds[runEnd]!.start === null) {
      runWords += rawBounds[runEnd]!.wordCount;
      runEnd++;
    }

    const spanStart = segments.length > 0 ? segments[segments.length - 1]!.endTime : 0;
    const nextKnownStart =
      runEnd < turns.length && rawBounds[runEnd]!.start !== null
        ? rawBounds[runEnd]!.start!
        : finalDuration;
    const spanDuration = Math.max(nextKnownStart - spanStart, (runEnd - i) * 1.5);

    let acc = spanStart;
    for (let k = i; k < runEnd; k++) {
      const frac = rawBounds[k]!.wordCount / Math.max(runWords, 1);
      const segDur = Math.max(0.5, spanDuration * frac);
      const segStart = Number(acc.toFixed(2));
      const segEnd = Number((acc + segDur).toFixed(2));
      segments.push({
        speaker: turns[k]!.speaker,
        startTime: segStart,
        endTime: segEnd,
        text: turns[k]!.text,
      });
      acc += segDur;
    }
    i = runEnd;
  }

  return segments;
}

/**
 * Estimates timestamps proportionally by word count when only audio duration +
 * transcript text are available (offline/fallback mode).
 */
export function estimateSegmentsFromTranscript(
  rawTranscript: string,
  totalDurationSec: number
): DiarizedTranscriptSegment[] {
  const turns = parseTranscriptTurns(rawTranscript);
  if (turns.length === 0) return [];

  const counts = turns.map((t) => Math.max(tokenize(t.text).length, 1));
  const totalWords = counts.reduce((sum, c) => sum + c, 0);
  const safeDuration = Math.max(totalDurationSec, totalWords * 0.42, turns.length * 2);

  let cursor = 0;
  return turns.map((turn, idx) => {
    const share = (counts[idx]! / Math.max(totalWords, 1)) * safeDuration;
    const startTime = Number(cursor.toFixed(2));
    const endTime = Number(Math.min(safeDuration, cursor + Math.max(share, 0.8)).toFixed(2));
    cursor = endTime;
    return {
      speaker: turn.speaker,
      startTime,
      endTime,
      text: turn.text,
    };
  });
}

/**
 * Parses WAV header duration accurately, or estimates duration for compressed audio
 * (MP3/M4A/OGG assuming ~128kbps = 16KB/s).
 */
export function estimateAudioDurationSec(buffer: Buffer, mimeType: string): number {
  if (
    (mimeType.includes("wav") || buffer.subarray(0, 4).toString("ascii") === "RIFF") &&
    buffer.length >= 44 &&
    buffer.subarray(8, 12).toString("ascii") === "WAVE"
  ) {
    const byteRate = buffer.readUInt32LE(28);
    // Find "data" chunk
    let offset = 12;
    while (offset + 8 <= buffer.length) {
      const chunkId = buffer.subarray(offset, offset + 4).toString("ascii");
      const chunkSize = buffer.readUInt32LE(offset + 4);
      if (chunkId === "data" && byteRate > 0) {
        return Number((chunkSize / byteRate).toFixed(2));
      }
      offset += 8 + chunkSize;
    }
  }
  // Fallback estimate (~16 KB/sec for 128 kbps audio, clamped to at least 15s)
  return Number(Math.max(15, buffer.length / 16000).toFixed(2));
}
