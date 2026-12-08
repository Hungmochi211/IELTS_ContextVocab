import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, screen, waitFor } from "@testing-library/react";
import { InteractiveText } from "./interactive-text";

describe("InteractiveText — Strict Mode Isolation (Study vs. Test Mode)", () => {
  const sampleText =
    "Urban planners must mitigate congestion across growing cities. Public transit reduces emissions.";
  const fetchSpy = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchSpy);
    fetchSpy.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("never calls lookup APIs on hover and silently pins on click in TEST mode", async () => {
    const onPinTestVocab = vi.fn().mockResolvedValue(undefined);
    const onSaveStudyVocab = vi.fn().mockResolvedValue(undefined);

    render(
      <InteractiveText
        text={sampleText}
        mode="TEST"
        savedVocabs={[]}
        onSaveStudyVocab={onSaveStudyVocab}
        onPinTestVocab={onPinTestVocab}
      />
    );

    const mitigateEl = screen.getByText("mitigate");
    fireEvent.mouseEnter(mitigateEl);

    await new Promise((r) => setTimeout(r, 150));
    expect(fetchSpy).not.toHaveBeenCalled();

    fireEvent.click(mitigateEl);
    await waitFor(() => {
      expect(onPinTestVocab).toHaveBeenCalledWith({
        term: "mitigate",
        contextSentence:
          "Urban planners must mitigate congestion across growing cities.",
      });
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fetches Tier-1 quick lookup on hover in STUDY mode and renders Vietnamese meaning", async () => {
    fetchSpy.mockResolvedValue({
      ok: true,
      json: async () => ({
        found: true,
        word: "mitigate",
        ipa: "/ˈmɪt.ɪ.ɡeɪt/",
        pos: "v",
        meaningVi: "giảm nhẹ, làm dịu bớt",
        latencyMs: 3.2,
      }),
    });

    const onPinTestVocab = vi.fn().mockResolvedValue(undefined);
    const onSaveStudyVocab = vi.fn().mockResolvedValue(undefined);

    render(
      <InteractiveText
        text={sampleText}
        mode="STUDY"
        savedVocabs={[]}
        onSaveStudyVocab={onSaveStudyVocab}
        onPinTestVocab={onPinTestVocab}
      />
    );

    const mitigateEl = screen.getByText("mitigate");
    fireEvent.mouseEnter(mitigateEl);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/api/lookup/quick?word=mitigate");
    });

    await waitFor(() => {
      expect(screen.getByText("giảm nhẹ, làm dịu bớt")).toBeInTheDocument();
    });
  });
});
