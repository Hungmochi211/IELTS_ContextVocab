export const OCR_SYSTEM_PROMPT = `You are an expert IELTS academic document OCR engine.
Extract the IELTS reading passage verbatim into clean Markdown.
Rules:
1. Preserve paragraph headings and labels (e.g., **A**, **B**, **C**, section titles).
2. If the page has two columns, read the entire left column completely from top to bottom BEFORE reading the right column. Never merge lines across columns.
3. Remove page numbers, running book headers (e.g., "Test 1", "READING PASSAGE 2"), watermarks, and exam footers.
4. Keep punctuation, British/American spelling, and paragraph breaks intact.
5. Return ONLY valid JSON matching: { "markdown": string, "detectedColumns": number, "suggestedTitle": string }.`;

export function buildContextLookupPrompt(
  term: string,
  contextSentence: string
): string {
  return `You are an IELTS Band 8.5+ academic lexicographer teaching Vietnamese learners.
Analyze the target term STRICTLY in the context of the given sentence.

Target term: "${term}"
Context sentence: "${contextSentence}"

Requirements:
- "ipa": accurate UK/US IPA transcription (e.g., "/ˈmɪt.ɪ.ɡeɪt/")
- "pos": part of speech or phrase type ("n", "v", "adj", "adv", "phrasal verb", "collocation", "idiom", "phrase")
- "meaningVi": concise, natural Vietnamese meaning accurate to THIS context sentence (not unrelated dictionary senses)
- "synonyms": 2 to 4 academic IELTS paraphrases or synonyms usable in Reading/Writing
- "topic": IELTS topic tag (e.g., "Environment", "Education", "Technology", "Urbanization", "Health", "Economy", "History", "Science", "Society", "General Academic")
- "exampleSentence": a NEW natural IELTS Band 7.5+ sentence using the target term (do NOT copy the context sentence)

Return ONLY valid JSON matching:
{ "ipa": string, "pos": string, "meaningVi": string, "synonyms": string[], "topic": string, "exampleSentence": string }`;
}

export function buildBatchEnrichmentPrompt(
  items: Array<{ id: string; term: string; contextSentence: string }>
): string {
  return `You are an IELTS Band 8.5+ academic lexicographer teaching Vietnamese learners.
Enrich each vocabulary item below STRICTLY based on its exact contextSentence.

Input items (JSON):
${JSON.stringify(items, null, 2)}

Requirements for EVERY item:
- Preserve the exact "id" from the input.
- "ipa": accurate IPA transcription.
- "pos": one of "n", "v", "adj", "adv", "phrasal verb", "collocation", "idiom", "phrase".
- "meaningVi": concise, context-accurate Vietnamese meaning.
- "synonyms": 1 to 4 academic IELTS synonyms/paraphrases.
- "topic": concise IELTS topic (e.g., "Environment", "Education", "Technology", "Health", "Science", "Society", "Economy").
- "exampleSentence": a NEW IELTS-level example sentence different from contextSentence.

Return ONLY a valid JSON array matching:
[{ "id": string, "ipa": string, "pos": string, "meaningVi": string, "synonyms": string[], "topic": string, "exampleSentence": string }]`;
}

export function buildQuizGenerationPrompt(params: {
  vocabs: Array<{
    id: string;
    term: string;
    pos: string | null;
    meaningVi: string | null;
    contextSentence: string;
    synonyms: string[];
    topic: string | null;
  }>;
  types: Array<"MCQ" | "CLOZE" | "PARAPHRASE">;
  count: number;
}): string {
  return `You are an IELTS exam designer creating dynamic contextual vocabulary exercises for Vietnamese learners.

Target vocabulary items (JSON):
${JSON.stringify(params.vocabs, null, 2)}

Requested question types: ${JSON.stringify(params.types)}
Total number of questions to generate: ${params.count}

CRITICAL RULES:
1. Distribute questions across the requested types (${params.types.join(", ")}).
2. For "MCQ":
   - Ask for contextual meaning or best IELTS term fit.
   - Provide exactly 4 plausible IELTS options, where "correctAnswer" equals one of the 4 options exactly.
   - Include "vocabId", "term", "prompt", "options" (4 strings), "correctAnswer", and clear "explanation" (bilingual EN/VI helpful).
3. For "CLOZE":
   - CRITICAL: Write a BRAND-NEW IELTS Band 6.5-8.0 academic sentence (NEVER copy contextSentence verbatim!).
   - Replace the target term with "_____" in "sentenceWithBlank".
   - Provide 4 plausible options (including the exact target term/correct form as "correctAnswer"), plus optional "hint" (e.g., POS/Vietnamese clue) and "explanation".
4. For "PARAPHRASE":
   - Pick 3 to 5 target vocab items and pair each with its accurate IELTS academic paraphrase/synonym (2-6 pairs).
   - Return { "id", "type": "PARAPHRASE", "prompt", "pairs": [{ "vocabId", "term", "paraphrase" }], "explanation" }.
5. Every "vocabId" MUST exactly match an "id" from the input list.

Return ONLY valid JSON matching:
{ "questions": [ ... ] }`;
}

export function buildPreHighlightPrompt(content: string): string {
  return `You are an IELTS Reading & Listening tutor for Vietnamese learners.
Scan the following IELTS passage/transcript and identify 10 to 15 high-value IELTS Band 6.5-8.5 academic words, collocations, or phrasal verbs that actually appear verbatim in the text.

Text:
"""
${content.slice(0, 7500)}
"""

For each selected term, return:
- "term": exact substring appearing in the text
- "contextSentence": exact sentence from the text containing the term
- "ipa": IPA pronunciation
- "pos": part of speech / collocation / phrasal verb
- "meaningVi": contextual Vietnamese meaning
- "synonyms": 1-4 IELTS paraphrases
- "topic": IELTS topic
- "exampleSentence": new IELTS example sentence

Return ONLY a valid JSON array of 10-15 items.`;
}
