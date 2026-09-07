import { describe, expect, it } from "vitest";
import { newCardRecordFields, reviewBinary, reviewCard, isDue, GRADE_LABELS } from "@/lib/srs";
import type { SrsCardRecord } from "@/lib/db";

const FIXED_NOW = new Date("2025-06-15T12:00:00Z");

function makeCard(partial: Partial<SrsCardRecord> = {}): SrsCardRecord {
  return {
    id: "test:01:1.1",
    courseId: "test",
    moduleId: "01",
    questionId: "1.1",
    kind: "quiz",
    front: "front",
    back: "back",
    explanation: "",
    ...newCardRecordFields(FIXED_NOW),
    starred: false,
    createdAt: FIXED_NOW.toISOString(),
    updatedAt: FIXED_NOW.toISOString(),
    ...partial,
  };
}

describe("srs", () => {
  describe("#newCardRecordFields", () => {
    describe("given no arguments", () => {
      it("returns state 0 with reps and lapses at 0", () => {
        expect(newCardRecordFields(FIXED_NOW)).toEqual({
          state: 0,
          reps: 0,
          lapses: 0,
          stability: 0,
          difficulty: 0,
          due: expect.any(String),
          lastReviewed: null,
        });
      });

      it("sets due to now or earlier", () => {
        const fields = newCardRecordFields(FIXED_NOW);
        expect(new Date(fields.due).getTime()).toBeLessThanOrEqual(FIXED_NOW.getTime());
      });
    });
  });

  describe("#reviewCard", () => {
    describe("given a new card graded Good", () => {
      it("schedules in the future and increments reps", () => {
        const card = makeCard();
        const updated = reviewCard(card, 3, FIXED_NOW);
        expect({ reps: updated.reps, stateNotZero: updated.state !== 0, dueInFuture: new Date(updated.due!).getTime() > FIXED_NOW.getTime() }).toEqual({
          reps: 1,
          stateNotZero: true,
          dueInFuture: true,
        });
      });
    });

    describe("given a graduated card graded Again", () => {
      it("increments lapses and schedules within a day", () => {
        const card = makeCard({ state: 2, reps: 3, lapses: 0, stability: 5, difficulty: 5 });
        const updated = reviewCard(card, 1, FIXED_NOW);
        expect({ lapses: updated.lapses, dueWithinDay: new Date(updated.due!).getTime() < FIXED_NOW.getTime() + 86400_000 }).toEqual({
          lapses: 1,
          dueWithinDay: true,
        });
      });
    });

    describe("given a graduated card graded Hard vs Good", () => {
      it("Hard schedules sooner than Good", () => {
        const card = makeCard({ state: 2, reps: 3, stability: 5, difficulty: 5 });
        const good = reviewCard(card, 3, FIXED_NOW);
        const hard = reviewCard(card, 2, FIXED_NOW);
        expect(new Date(hard.due!).getTime()).toBeLessThanOrEqual(new Date(good.due!).getTime());
      });
    });

    describe("given a graduated card graded Easy vs Good", () => {
      it("Easy schedules further out than Good", () => {
        const card = makeCard({ state: 2, reps: 3, stability: 5, difficulty: 5 });
        const good = reviewCard(card, 3, FIXED_NOW);
        const easy = reviewCard(card, 4, FIXED_NOW);
        expect(new Date(easy.due!).getTime()).toBeGreaterThanOrEqual(new Date(good.due!).getTime());
      });
    });

    describe("given multiple sequential reviews", () => {
      it("increments reps each time", () => {
        let card = makeCard();
        card = { ...card, ...reviewCard(card, 3, FIXED_NOW) };
        expect(card.reps).toBe(1);
        card = { ...card, ...reviewCard(card, 3, FIXED_NOW) };
        expect(card.reps).toBe(2);
        card = { ...card, ...reviewCard(card, 3, FIXED_NOW) };
        expect(card.reps).toBe(3);
      });
    });

    describe("given a review with explicit timestamp", () => {
      it("sets updatedAt to that timestamp", () => {
        const card = makeCard();
        const updated = reviewCard(card, 3, FIXED_NOW);
        expect(updated.updatedAt).toBe(FIXED_NOW.toISOString());
      });
    });

    describe("given a review result merged over original card", () => {
      it("preserves original id and courseId", () => {
        const card = makeCard({ id: "my-card", courseId: "my-course" });
        const updated = { ...card, ...reviewCard(card, 3, FIXED_NOW) };
        expect(updated).toEqual(expect.objectContaining({ id: "my-card", courseId: "my-course", reps: 1 }));
      });
    });

    describe("given a New card graded Easy", () => {
      it("skips learning steps and schedules in future", () => {
        const card = makeCard();
        const updated = reviewCard(card, 4, FIXED_NOW);
        expect({ repsAtLeast1: updated.reps! >= 1, dueInFuture: new Date(updated.due!).getTime() > FIXED_NOW.getTime() }).toEqual({
          repsAtLeast1: true,
          dueInFuture: true,
        });
      });
    });
  });

  describe("#reviewBinary", () => {
    describe("given correct=true", () => {
      it("maps to Good grade (later due date)", () => {
        const card = makeCard();
        const correct = reviewBinary(card, true, FIXED_NOW);
        const wrong = reviewBinary(card, false, FIXED_NOW);
        expect(new Date(correct.due!).getTime()).toBeGreaterThan(new Date(wrong.due!).getTime());
      });
    });

    describe("given correct=false", () => {
      it("maps to Again grade (earlier due date)", () => {
        const card = makeCard();
        const good = reviewBinary(card, true, FIXED_NOW);
        const again = reviewBinary(card, false, FIXED_NOW);
        expect(new Date(good.due!).getTime()).toBeGreaterThanOrEqual(new Date(again.due!).getTime());
      });
    });
  });

  describe("#isDue", () => {
    describe("given a new card (state=0)", () => {
      it("returns true", () => {
        expect(isDue(makeCard(), FIXED_NOW)).toBe(true);
      });
    });

    describe("given a graduated card with due in the future", () => {
      it("returns false", () => {
        const future = makeCard({ state: 2, due: new Date(FIXED_NOW.getTime() + 86400_000).toISOString() });
        expect(isDue(future, FIXED_NOW)).toBe(false);
      });
    });

    describe("given a graduated card with due in the past", () => {
      it("returns true", () => {
        const card = makeCard({ state: 2, due: new Date(FIXED_NOW.getTime() - 1000).toISOString() });
        expect(isDue(card, FIXED_NOW)).toBe(true);
      });
    });

    describe("given a graduated card with due exactly now", () => {
      it("returns true", () => {
        const card = makeCard({ state: 2, due: FIXED_NOW.toISOString() });
        expect(isDue(card, FIXED_NOW)).toBe(true);
      });
    });
  });

  describe("GRADE_LABELS", () => {
    it("maps all four grades to human-readable labels", () => {
      expect(GRADE_LABELS).toEqual({ 1: "Again", 2: "Hard", 3: "Good", 4: "Easy" });
    });
  });
});
