"use client";

export type TtsAccent = "en-GB" | "en-US";

const TTS_ACCENT_STORAGE_KEY = "ielts_tts_accent";

export function getSavedTtsAccent(): TtsAccent {
  if (typeof window === "undefined") return "en-GB";
  const saved = window.localStorage.getItem(TTS_ACCENT_STORAGE_KEY);
  return saved === "en-US" ? "en-US" : "en-GB";
}

export function setSavedTtsAccent(accent: TtsAccent): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TTS_ACCENT_STORAGE_KEY, accent);
}

export function speakEnglishTerm(text: string, accent?: TtsAccent) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const chosenAccent = accent ?? getSavedTtsAccent();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = chosenAccent;
    utterance.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === chosenAccent) ??
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utterance.voice = preferred;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser TTS permission errors
  }
}
