import { describe, expect, it } from "vitest";
import { buildMorphologicalCandidates } from "./lookup";
import { SEED_DICTIONARY_MAP } from "./seed-data";

describe("Tier-1 Dictionary Lookup & Morphological Stemming", () => {
  it("maps inflected English words to base lemmas in the seed dictionary", () => {
    const samples: Array<[string, string]> = [
      ["mitigating", "mitigate"],
      ["exacerbated", "exacerbate"],
      ["emissions", "emission"],
      ["fluctuates", "fluctuate"],
      ["subsidizing", "subsidize"],
    ];

    for (const [inflected, expectedLemma] of samples) {
      const candidates = buildMorphologicalCandidates(inflected);
      expect(candidates).toContain(expectedLemma);
      expect(SEED_DICTIONARY_MAP.get(expectedLemma)).toBeDefined();
    }
  });

  it("contains at least 200 seeded English-Vietnamese IELTS entries", () => {
    expect(SEED_DICTIONARY_MAP.size).toBeGreaterThanOrEqual(200);
  });
});
