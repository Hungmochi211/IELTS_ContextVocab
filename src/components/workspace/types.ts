export type WorkspaceMode = "STUDY" | "TEST";

export interface PreHighlightEntry {
  term: string;
  contextSentence: string;
  ipa: string;
  pos: string;
  meaningVi: string;
  synonyms: string[];
  topic: string;
  exampleSentence: string;
}

export interface TranscriptSegmentItem {
  id: string;
  orderIdx: number;
  speaker: string;
  startTime: number;
  endTime: number;
  text: string;
}

export interface VocabItem {
  id: string;
  lessonId: string | null;
  deckId: string | null;
  term: string;
  normalizedTerm: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string | null;
  contextSentence: string;
  synonyms: string[];
  topic: string | null;
  exampleSentence: string | null;
  isEnriched: boolean;
  mastery: "NEW" | "LEARNING" | "MASTERED";
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  deck?: { id: string; name: string } | null;
}

export interface LessonDetail {
  id: string;
  title: string;
  skill: "READING" | "LISTENING";
  topic: string | null;
  status: "PROCESSING" | "READY" | "FAILED";
  rawContent: string | null;
  audioUrl: string | null;
  imageUrls: string[];
  durationSec: number | null;
  errorMessage: string | null;
  preHighlights: PreHighlightEntry[] | null;
  completedAt: string | null;
  createdAt: string;
  segments: TranscriptSegmentItem[];
  vocabs: VocabItem[];
}

export interface DeckSummary {
  id: string;
  name: string;
  description: string | null;
  _count?: { vocabs: number };
}
