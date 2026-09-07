import { describe, expect, it } from "vitest";
import { cardToRow, rowToCard, attemptToRow, sessionToRow } from "@/lib/sync-transforms";
import type { SrsCardRecord, QuizAttemptRecord, StudySessionRecord } from "@/lib/db";

const now = "2025-07-01T12:00:00.000Z";

function makeSrsCard(overrides: Partial<SrsCardRecord> = {}): SrsCardRecord {
  return {
    id: "card-1",
    courseId: "course-a",
    moduleId: "mod-1",
    questionId: "q-1",
    kind: "quiz",
    front: "What is X?",
    back: "Y",
    explanation: "Because Z",
    stability: 2.5,
    difficulty: 0.3,
    state: 2,
    reps: 3,
    lapses: 1,
    due: now,
    lastReviewed: now,
    starred: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeAttempt(overrides: Partial<QuizAttemptRecord> = {}): QuizAttemptRecord {
  return {
    id: "att-1",
    courseId: "course-a",
    moduleId: "mod-1",
    quizType: "mcq",
    quizId: "quiz-1",
    score: 8,
    total: 10,
    durationSeconds: 120,
    answers: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeSession(overrides: Partial<StudySessionRecord> = {}): StudySessionRecord {
  return {
    id: "sess-1",
    courseId: "course-a",
    moduleId: "mod-1",
    type: "reading",
    durationSeconds: 300,
    score: null,
    total: null,
    startedAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("sync-transforms", () => {
  describe("#cardToRow", () => {
    describe("given a full SrsCardRecord", () => {
      it("maps all fields to snake_case", () => {
        expect(cardToRow(makeSrsCard(), "deck-abc")).toEqual({
          id: "card-1",
          deck_id: "deck-abc",
          front: "What is X?",
          back: "Y",
          question_id: "q-1",
          kind: "quiz",
          explanation: "Because Z",
          module_id: "mod-1",
          stability: 2.5,
          difficulty: 0.3,
          state: 2,
          reps: 3,
          lapses: 1,
          due_date: now,
          last_reviewed: now,
          starred: true,
          updated_at: now,
        });
      });
    });

    describe("given null questionId", () => {
      it("preserves null in the row", () => {
        expect(cardToRow(makeSrsCard({ questionId: null }), "deck-1").question_id).toBeNull();
      });
    });

    describe("given starred=false", () => {
      it("preserves false in the row", () => {
        expect(cardToRow(makeSrsCard({ starred: false }), "deck-1").starred).toBe(false);
      });
    });
  });

  describe("#rowToCard", () => {
    describe("given a full snake_case row", () => {
      it("maps all fields back to SrsCardRecord", () => {
        expect(rowToCard({
          id: "card-1",
          course_id: "course-a",
          module_id: "mod-1",
          question_id: "q-1",
          kind: "quiz",
          front: "What is X?",
          back: "Y",
          explanation: "Because Z",
          stability: 2.5,
          difficulty: 0.3,
          state: 2,
          reps: 3,
          lapses: 1,
          due_date: now,
          last_reviewed: now,
          starred: true,
          created_at: now,
          updated_at: now,
        })).toEqual({
          id: "card-1",
          courseId: "course-a",
          moduleId: "mod-1",
          questionId: "q-1",
          kind: "quiz",
          front: "What is X?",
          back: "Y",
          explanation: "Because Z",
          stability: 2.5,
          difficulty: 0.3,
          due: now,
          state: 2,
          reps: 3,
          lapses: 1,
          starred: true,
          lastReviewed: now,
          createdAt: now,
          updatedAt: now,
        });
      });
    });

    describe("given a row with only id", () => {
      it("defaults all missing fields", () => {
        expect(rowToCard({ id: "x" })).toEqual({
          id: "x",
          courseId: "",
          moduleId: "",
          questionId: null,
          kind: "user",
          front: "",
          back: "",
          explanation: "",
          stability: 0,
          difficulty: 0,
          due: expect.any(String),
          state: 0,
          lapses: 0,
          reps: 0,
          starred: false,
          lastReviewed: null,
          createdAt: "",
          updatedAt: "",
        });
      });
    });

    describe("given starred as truthy/falsy values", () => {
      it("coerces to boolean", () => {
        expect(rowToCard({ id: "x", starred: 1 }).starred).toBe(true);
        expect(rowToCard({ id: "x", starred: 0 }).starred).toBe(false);
        expect(rowToCard({ id: "x", starred: null }).starred).toBe(false);
      });
    });

    describe("given a cardToRow output", () => {
      it("roundtrips shared fields", () => {
        const original = makeSrsCard();
        const restored = rowToCard(cardToRow(original, "deck-1"));
        expect({ id: restored.id, front: restored.front, back: restored.back, stability: restored.stability, starred: restored.starred, moduleId: restored.moduleId }).toEqual({
          id: original.id,
          front: original.front,
          back: original.back,
          stability: original.stability,
          starred: original.starred,
          moduleId: original.moduleId,
        });
        // courseId is not in cardToRow (mapped via deck instead)
        expect(restored.courseId).toBe("");
      });
    });
  });

  describe("#attemptToRow", () => {
    describe("given a full QuizAttemptRecord", () => {
      it("maps all fields to snake_case", () => {
        expect(attemptToRow(makeAttempt(), "user-1")).toEqual({
          id: "att-1",
          user_id: "user-1",
          course_id: "course-a",
          module_id: "mod-1",
          quiz_type: "mcq",
          quiz_id: "quiz-1",
          score: 8,
          total: 10,
          duration_seconds: 120,
          updated_at: now,
        });
      });
    });

    describe("given null quizId", () => {
      it("preserves null", () => {
        expect(attemptToRow(makeAttempt({ quizId: null }), "user-1").quiz_id).toBeNull();
      });
    });

    describe("given cloze quiz type", () => {
      it("maps quiz_type correctly", () => {
        expect(attemptToRow(makeAttempt({ quizType: "cloze" }), "user-1").quiz_type).toBe("cloze");
      });
    });
  });

  describe("#sessionToRow", () => {
    describe("given a full StudySessionRecord", () => {
      it("maps all fields to snake_case", () => {
        expect(sessionToRow(makeSession(), "user-1")).toEqual({
          id: "sess-1",
          user_id: "user-1",
          course_id: "course-a",
          module_id: "mod-1",
          duration_seconds: 300,
          session_type: "reading",
          score: null,
          total: null,
          updated_at: now,
        });
      });
    });

    describe("given null moduleId", () => {
      it("preserves null", () => {
        expect(sessionToRow(makeSession({ moduleId: null }), "user-1").module_id).toBeNull();
      });
    });

    describe("given a quiz session with score", () => {
      it("preserves score, total, and session_type", () => {
        expect(sessionToRow(makeSession({ type: "quiz", score: 7, total: 10 }), "user-1")).toEqual(
          expect.objectContaining({ session_type: "quiz", score: 7, total: 10 }),
        );
      });
    });

    describe("given a review session", () => {
      it("preserves session_type as review", () => {
        expect(sessionToRow(makeSession({ type: "review" }), "user-1").session_type).toBe("review");
      });
    });
  });
});
