import {
  fsrs,
  generatorParameters,
  createEmptyCard,
  Rating,
  State,
  type Card as FsrsCard,
  type Grade,
} from "ts-fsrs";
import type { SrsCardRecord } from "./db";

const params = generatorParameters({ enable_fuzz: true });
const scheduler = fsrs(params);

function toFsrsCard(rec: Pick<SrsCardRecord, "stability" | "difficulty" | "due" | "state" | "lapses" | "reps" | "lastReviewed">): FsrsCard {
  return {
    due: new Date(rec.due),
    stability: rec.stability,
    difficulty: rec.difficulty,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: rec.reps,
    lapses: rec.lapses,
    state: rec.state as State,
    last_review: rec.lastReviewed ? new Date(rec.lastReviewed) : undefined,
  };
}

function fromFsrsCard(card: FsrsCard): Pick<SrsCardRecord, "stability" | "difficulty" | "due" | "state" | "lapses" | "reps" | "lastReviewed"> {
  return {
    stability: card.stability,
    difficulty: card.difficulty,
    due: card.due.toISOString(),
    state: card.state as number,
    lapses: card.lapses,
    reps: card.reps,
    lastReviewed: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function newCardRecordFields(now = new Date()) {
  const card = createEmptyCard(now);
  return fromFsrsCard(card);
}

export function isDue(rec: SrsCardRecord, now = new Date()): boolean {
  return rec.state !== State.New ? new Date(rec.due) <= now : true;
}

/** Apply a review grade (1=Again, 2=Hard, 3=Good, 4=Easy). Returns the patched fields. */
export function reviewCard(rec: SrsCardRecord, grade: Grade, now = new Date()): Partial<SrsCardRecord> {
  const scheduling = scheduler.repeat(toFsrsCard(rec), now)[grade];
  return { ...fromFsrsCard(scheduling.card), updatedAt: now.toISOString() };
}

/** Binary convenience for auto-created quiz cards: wrong=Again, right=Good. */
export function reviewBinary(rec: SrsCardRecord, correct: boolean, now = new Date()) {
  return reviewCard(rec, correct ? Rating.Good : Rating.Again, now);
}

export const GRADE_LABELS: Record<Grade, string> = {
  [Rating.Again]: "Again",
  [Rating.Hard]: "Hard",
  [Rating.Good]: "Good",
  [Rating.Easy]: "Easy",
};
