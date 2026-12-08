import { describe, expect, it } from "vitest";
import {
  extractContextSentence,
  parseReadingPassage,
  snapSelectionToWordBoundaries,
} from "./tokenizer";

describe("Text Tokenizer, Boundary Snapping & Context Extraction", () => {
  it("snaps partial multi-word selections across punctuation cleanly to word boundaries", () => {
    const text = "Governments must take decisive action, rather than merely talk.";
    // Simulate dragging from "dec" inside "decisive" to "act," including trailing comma
    const start = text.indexOf("cisive");
    const end = text.indexOf("action,") + "action,".length;
    const snapped = snapSelectionToWordBoundaries(text, start, end);
    expect(snapped.term).toBe("decisive action");
  });

  it("extracts exact containing sentence without breaking on Dr. or e.g.", () => {
    const para =
      "Dr. Smith noted that urban trees (e.g. oaks) cool streets. However, funding remains scarce across older districts.";
    const offset = para.indexOf("funding");
    expect(extractContextSentence(para, offset, "funding")).toBe(
      "However, funding remains scarce across older districts."
    );
    const offsetFirst = para.indexOf("urban trees");
    expect(extractContextSentence(para, offsetFirst, "urban trees")).toBe(
      "Dr. Smith noted that urban trees (e.g. oaks) cool streets."
    );
  });

  it("preserves IELTS paragraph labels A, B, C", () => {
    const raw = `## Urban Transit\n\n**A** First paragraph text.\n\n**B** Second paragraph text.`;
    const parsed = parseReadingPassage(raw);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toMatchObject({ isHeading: true, text: "Urban Transit" });
    expect(parsed[1]).toMatchObject({
      label: "A",
      isHeading: false,
      text: "First paragraph text.",
    });
    expect(parsed[2]).toMatchObject({
      label: "B",
      isHeading: false,
      text: "Second paragraph text.",
    });
  });
});
