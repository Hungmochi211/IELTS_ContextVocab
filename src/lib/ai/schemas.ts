import { z } from "zod";

export const OcrResultSchema = z.object({
  markdown: z.string(),
  detectedColumns: z.number().int().min(0).max(4).optional(),
  suggestedTitle: z.string().optional(),
});

export type OcrResult = z.infer<typeof OcrResultSchema>;

export const ContextLookupResultSchema = z.object({
  ipa: z.string().min(1),
  pos: z.string().min(1),
  meaningVi: z.string().min(1),
  synonyms: z.array(z.string().min(1)).min(1).max(4),
  topic: z.string().min(1),
  exampleSentence: z.string().min(1),
});

export type ContextLookupResult = z.infer<typeof ContextLookupResultSchema>;

export const BatchVocabEnrichmentItemSchema = z.object({
  id: z.string().min(1),
  ipa: z.string().min(1),
  pos: z.string().min(1),
  meaningVi: z.string().min(1),
  synonyms: z.array(z.string().min(1)).min(1).max(4),
  topic: z.string().min(1),
  exampleSentence: z.string().min(1),
});

export const BatchVocabEnrichmentSchema = z.array(
  BatchVocabEnrichmentItemSchema
);

export type BatchVocabEnrichmentItem = z.infer<
  typeof BatchVocabEnrichmentItemSchema
>;

export const McqQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.literal("MCQ"),
  vocabId: z.string().min(1),
  term: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
  explanation: z.string().min(1),
});

export const ClozeQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.literal("CLOZE"),
  vocabId: z.string().min(1),
  term: z.string().min(1),
  sentenceWithBlank: z.string().min(1),
  hint: z.string().optional(),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.string().min(1),
  explanation: z.string().min(1),
});

export const ParaphrasePairSchema = z.object({
  vocabId: z.string().min(1),
  term: z.string().min(1),
  paraphrase: z.string().min(1),
});

export const ParaphraseQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.literal("PARAPHRASE"),
  prompt: z.string().min(1),
  pairs: z.array(ParaphrasePairSchema).min(2).max(6),
  explanation: z.string().min(1),
});

export const QuizQuestionSchema = z.discriminatedUnion("type", [
  McqQuestionSchema,
  ClozeQuestionSchema,
  ParaphraseQuestionSchema,
]);

export const QuizGenerationOutputSchema = z.object({
  questions: z.array(QuizQuestionSchema).min(1),
});

export type McqQuestion = z.infer<typeof McqQuestionSchema>;
export type ClozeQuestion = z.infer<typeof ClozeQuestionSchema>;
export type ParaphraseQuestion = z.infer<typeof ParaphraseQuestionSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const PreHighlightItemSchema = z.object({
  term: z.string().min(1),
  contextSentence: z.string().min(1),
  ipa: z.string().min(1),
  pos: z.string().min(1),
  meaningVi: z.string().min(1),
  synonyms: z.array(z.string().min(1)).min(1).max(4),
  topic: z.string().min(1),
  exampleSentence: z.string().min(1),
});

export const PreHighlightOutputSchema = z.array(PreHighlightItemSchema).max(20);
export type PreHighlightItem = z.infer<typeof PreHighlightItemSchema>;

export const TranscriptSegmentOutputSchema = z.object({
  speaker: z.string().min(1),
  startTime: z.number().nonnegative(),
  endTime: z.number().nonnegative(),
  text: z.string().min(1),
});

export const DiarizedTranscriptSchema = z
  .array(TranscriptSegmentOutputSchema)
  .min(1);

export type DiarizedTranscriptSegment = z.infer<
  typeof TranscriptSegmentOutputSchema
>;
