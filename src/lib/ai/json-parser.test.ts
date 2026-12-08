import { describe, expect, it } from "vitest";
import {
  AiStructuredOutputError,
  extractJsonString,
  parseStructuredJson,
  withStructuredRetry,
} from "./json-parser";
import {
  BatchVocabEnrichmentSchema,
  ContextLookupResultSchema,
  QuizGenerationOutputSchema,
} from "./schemas";

describe("LLM Structured JSON Parser & Zod Schemas", () => {
  it("extracts JSON wrapped in markdown code fences or prose", () => {
    const fenced = 'Here is your JSON:\n```json\n{"a": 1}\n```\nDone.';
    expect(extractJsonString(fenced)).toBe('{"a": 1}');

    const proseWrapped = 'Sure! [{"id": "1"}] Hope this helps.';
    expect(extractJsonString(proseWrapped)).toBe('[{"id": "1"}]');
  });

  it("validates ContextLookupResultSchema strictly", () => {
    const valid = JSON.stringify({
      ipa: "/ˈmɪt.ɪ.ɡeɪt/",
      pos: "v",
      meaningVi: "giảm nhẹ tác động tiêu cực",
      synonyms: ["alleviate", "lessen"],
      topic: "Environment",
      exampleSentence: "Strict rules mitigate air pollution.",
    });

    const parsed = parseStructuredJson(valid, ContextLookupResultSchema);
    expect(parsed.pos).toBe("v");
    expect(parsed.synonyms).toEqual(["alleviate", "lessen"]);
  });

  it("rejects malformed or incomplete LLM payloads with AiStructuredOutputError", () => {
    expect(() =>
      parseStructuredJson("{not valid json", ContextLookupResultSchema)
    ).toThrow(AiStructuredOutputError);

    expect(() =>
      parseStructuredJson(
        JSON.stringify({ ipa: "/x/", pos: "v", synonyms: [] }),
        ContextLookupResultSchema
      )
    ).toThrow(AiStructuredOutputError);
  });

  it("retries and recovers on second attempt via withStructuredRetry", async () => {
    let calls = 0;
    const data = await withStructuredRetry(
      async (attempt) => {
        calls++;
        if (attempt === 1) return "not-json";
        return JSON.stringify([
          {
            id: "v1",
            ipa: "/ɪˈrəʊd/",
            pos: "v",
            meaningVi: "xói mòn",
            synonyms: ["wear away", "deteriorate"],
            topic: "Environment",
            exampleSentence: "Coastal winds erode the sandstone cliffs.",
          },
        ]);
      },
      BatchVocabEnrichmentSchema,
      2
    );

    expect(calls).toBe(2);
    expect(data).toHaveLength(1);
    expect(data[0]?.id).toBe("v1");
  });

  it("validates mixed MCQ, CLOZE, and PARAPHRASE QuizGenerationOutputSchema", () => {
    const raw = JSON.stringify({
      questions: [
        {
          id: "q1",
          type: "MCQ",
          vocabId: "v1",
          term: "mitigate",
          prompt: "Choose the meaning",
          options: ["A", "B", "C", "D"],
          correctAnswer: "A",
          explanation: "A is right",
        },
        {
          id: "q2",
          type: "CLOZE",
          vocabId: "v2",
          term: "resilient",
          sentenceWithBlank: "Cities must build _____ infrastructure.",
          options: ["resilient", "scarce", "obsolete", "arbitrary"],
          correctAnswer: "resilient",
          explanation: "Fits context",
        },
        {
          id: "q3",
          type: "PARAPHRASE",
          prompt: "Match terms",
          pairs: [
            { vocabId: "v1", term: "mitigate", paraphrase: "alleviate" },
            { vocabId: "v2", term: "scarce", paraphrase: "insufficient" },
          ],
          explanation: "Academic synonyms",
        },
      ],
    });

    const parsed = parseStructuredJson(raw, QuizGenerationOutputSchema);
    expect(parsed.questions).toHaveLength(3);
    expect(parsed.questions[2]?.type).toBe("PARAPHRASE");
  });
});
