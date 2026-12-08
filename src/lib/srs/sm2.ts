export type SrsRating = "AGAIN" | "GOOD" | "EASY";
export type SrsMastery = "NEW" | "LEARNING" | "MASTERED";

export interface Sm2State {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface Sm2Result extends Sm2State {
  nextReviewAt: Date;
  mastery: SrsMastery;
}

const MIN_EASE_FACTOR = 1.3;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function qualityFromRating(rating: SrsRating): number {
  switch (rating) {
    case "AGAIN":
      return 1;
    case "GOOD":
      return 4;
    case "EASY":
      return 5;
  }
}

/**
 * Pure SM-2 Spaced Repetition scheduler mapped to 3 UX ratings:
 * - AGAIN (Hard, q=1): resets repetitions to 0, interval to 1 day (review tomorrow / soon), lowers EF.
 * - GOOD (Medium, q=4): standard SM-2 progression (1d -> 6d -> round(interval * EF)).
 * - EASY (Mastered, q=5): accelerated progression with 1.3x easy bonus and higher EF.
 */
export function calculateSm2(
  state: Sm2State,
  rating: SrsRating,
  now: Date = new Date()
): Sm2Result {
  const q = qualityFromRating(rating);
  const currentEf = Math.max(MIN_EASE_FACTOR, state.easeFactor || 2.5);
  const currentReps = Math.max(0, state.repetitions || 0);
  const currentInterval = Math.max(0, state.intervalDays || 0);

  let nextEf =
    currentEf + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  nextEf = Number(Math.max(MIN_EASE_FACTOR, nextEf).toFixed(2));

  let nextReps: number;
  let nextIntervalDays: number;

  if (rating === "AGAIN") {
    nextReps = 0;
    nextIntervalDays = 1;
  } else {
    nextReps = currentReps + 1;
    if (nextReps === 1) {
      nextIntervalDays = rating === "EASY" ? 4 : 1;
    } else if (nextReps === 2) {
      nextIntervalDays = rating === "EASY" ? 10 : 6;
    } else {
      const base = Math.max(1, currentInterval);
      const multiplier = rating === "EASY" ? nextEf * 1.3 : nextEf;
      nextIntervalDays = Math.max(base + 1, Math.round(base * multiplier));
    }
  }

  let mastery: SrsMastery;
  if (rating === "AGAIN") {
    mastery = "LEARNING";
  } else if (nextReps >= 3 && nextIntervalDays >= 14) {
    mastery = "MASTERED";
  } else if (rating === "EASY" && nextReps >= 2) {
    mastery = "MASTERED";
  } else {
    mastery = "LEARNING";
  }

  const nextReviewAt = new Date(now.getTime() + nextIntervalDays * MS_PER_DAY);

  return {
    easeFactor: nextEf,
    intervalDays: nextIntervalDays,
    repetitions: nextReps,
    nextReviewAt,
    mastery,
  };
}

/**
 * Computes interval previews for all 3 buttons to display on the flashcard UI.
 */
export function previewSm2Intervals(
  state: Sm2State,
  now: Date = new Date()
): Record<SrsRating, number> {
  return {
    AGAIN: calculateSm2(state, "AGAIN", now).intervalDays,
    GOOD: calculateSm2(state, "GOOD", now).intervalDays,
    EASY: calculateSm2(state, "EASY", now).intervalDays,
  };
}

/**
 * Flags a vocabulary item missed during a Dynamic Practice Quiz so it surfaces
 * immediately in the SRS due queue.
 */
export function buildMissedQuizSrsReset(
  state: Sm2State,
  now: Date = new Date()
): Sm2Result {
  const reducedEf = Number(
    Math.max(MIN_EASE_FACTOR, (state.easeFactor || 2.5) - 0.2).toFixed(2)
  );
  return {
    easeFactor: reducedEf,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: now,
    mastery: "LEARNING",
  };
}
