import { describe, expect, it } from "vitest";
import {
  buildMissedQuizSrsReset,
  calculateSm2,
  previewSm2Intervals,
} from "./sm2";

describe("SM-2 Spaced Repetition Scheduler", () => {
  const baseDate = new Date("2026-12-05T00:00:00.000Z");

  it("progresses properly on consecutive GOOD ratings", () => {
    const r1 = calculateSm2(
      { easeFactor: 2.5, intervalDays: 0, repetitions: 0 },
      "GOOD",
      baseDate
    );
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);
    expect(r1.easeFactor).toBe(2.5);
    expect(r1.mastery).toBe("LEARNING");
    expect(r1.nextReviewAt.toISOString()).toBe("2026-12-06T00:00:00.000Z");

    const r2 = calculateSm2(r1, "GOOD", r1.nextReviewAt);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(6);
    expect(r2.mastery).toBe("LEARNING");

    const r3 = calculateSm2(r2, "GOOD", r2.nextReviewAt);
    expect(r3.repetitions).toBe(3);
    expect(r3.intervalDays).toBe(15); // round(6 * 2.5)
    expect(r3.mastery).toBe("MASTERED");
  });

  it("accelerates intervals and boosts easeFactor on EASY ratings", () => {
    const r1 = calculateSm2(
      { easeFactor: 2.5, intervalDays: 0, repetitions: 0 },
      "EASY",
      baseDate
    );
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(4);
    expect(r1.easeFactor).toBe(2.6);
    expect(r1.mastery).toBe("LEARNING");

    const r2 = calculateSm2(r1, "EASY", r1.nextReviewAt);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(10);
    expect(r2.easeFactor).toBe(2.7);
    expect(r2.mastery).toBe("MASTERED");
  });

  it("resets repetitions and floors easeFactor at 1.3 on repeated AGAIN ratings", () => {
    let state = { easeFactor: 1.5, intervalDays: 12, repetitions: 4 };
    const r1 = calculateSm2(state, "AGAIN", baseDate);
    expect(r1.repetitions).toBe(0);
    expect(r1.intervalDays).toBe(1);
    expect(r1.mastery).toBe("LEARNING");
    expect(r1.easeFactor).toBe(1.3);

    state = r1;
    const r2 = calculateSm2(state, "AGAIN", baseDate);
    expect(r2.easeFactor).toBe(1.3);
  });

  it("computes button interval previews cleanly", () => {
    const preview = previewSm2Intervals(
      { easeFactor: 2.5, intervalDays: 6, repetitions: 2 },
      baseDate
    );
    expect(preview.AGAIN).toBe(1);
    expect(preview.GOOD).toBe(15);
    expect(preview.EASY).toBeGreaterThan(preview.GOOD);
  });

  it("resets missed quiz words immediately for earlier SRS review", () => {
    const reset = buildMissedQuizSrsReset(
      { easeFactor: 2.5, intervalDays: 15, repetitions: 3 },
      baseDate
    );
    expect(reset.repetitions).toBe(0);
    expect(reset.intervalDays).toBe(0);
    expect(reset.easeFactor).toBe(2.3);
    expect(reset.nextReviewAt.getTime()).toBe(baseDate.getTime());
    expect(reset.mastery).toBe("LEARNING");
  });
});
