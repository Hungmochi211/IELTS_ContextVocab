import { describe, expect, it } from "vitest";
import {
  alignTranscriptWithAsrWords,
  estimateAudioDurationSec,
  parseTranscriptTurns,
} from "./audio-align";

describe("Listening Transcript Parser & Forced Alignment", () => {
  it("parses explicit speaker labels cleanly", () => {
    const raw = `Interviewer: Welcome to the lab today.\nDr. Patel: Thanks for inviting me.\nWe have exciting data.\nInterviewer: Let's hear it.`;
    const turns = parseTranscriptTurns(raw);
    expect(turns).toHaveLength(3);
    expect(turns[0]).toEqual({
      speaker: "Interviewer",
      text: "Welcome to the lab today.",
    });
    expect(turns[1]).toEqual({
      speaker: "Dr. Patel",
      text: "Thanks for inviting me. We have exciting data.",
    });
    expect(turns[2]?.speaker).toBe("Interviewer");
  });

  it("maps accurate startTime/endTime onto user transcript from ASR words", () => {
    const transcript = `Speaker A: Rapid urbanization creates congestion.\nSpeaker B: Public transit mitigates emissions.`;
    const asrWords = [
      { word: "Rapid", start: 0.5, end: 0.9 },
      { word: "urbanization", start: 0.95, end: 1.7 },
      { word: "creates", start: 1.75, end: 2.1 },
      { word: "congestion.", start: 2.15, end: 2.9 },
      { word: "Public", start: 3.4, end: 3.8 },
      { word: "transit", start: 3.85, end: 4.3 },
      { word: "mitigates", start: 4.35, end: 5.0 },
      { word: "emissions.", start: 5.05, end: 5.8 },
    ];

    const segments = alignTranscriptWithAsrWords(transcript, asrWords, 6.0);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({
      speaker: "Speaker A",
      startTime: 0.5,
      endTime: 2.9,
    });
    expect(segments[1]).toMatchObject({
      speaker: "Speaker B",
      startTime: 3.4,
      endTime: 5.8,
    });
  });

  it("reads exact duration from a valid PCM WAV header", () => {
    // 1 second of 16-bit mono 16kHz PCM = 32000 bytes data chunk
    const header = Buffer.alloc(44 + 32000);
    header.write("RIFF", 0, "ascii");
    header.writeUInt32LE(36 + 32000, 4);
    header.write("WAVE", 8, "ascii");
    header.write("fmt ", 12, "ascii");
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(1, 22); // mono
    header.writeUInt32LE(16000, 24); // sampleRate
    header.writeUInt32LE(32000, 28); // byteRate
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write("data", 36, "ascii");
    header.writeUInt32LE(32000, 40);

    expect(estimateAudioDurationSec(header, "audio/wav")).toBe(1);
  });
});
