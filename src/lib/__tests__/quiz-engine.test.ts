import { describe, expect, it } from "vitest";
import { initQuizState, isCorrect, quizReducer } from "@/lib/quiz-engine";
import type { QuizQuestionLike } from "@/lib/quiz-engine";

const q: QuizQuestionLike = {
  id: "1.1",
  question: "Pick one",
  options: { a: "Alpha", b: "Beta" },
  answer: "b",
  explanation: "because",
};

const q2: QuizQuestionLike = {
  id: "1.2",
  question: "Another",
  options: { a: "X", b: "Y", c: "Z" },
  answer: "c",
  explanation: "reason",
};

describe("quiz-engine", () => {
  describe("#initQuizState", () => {
    it("returns empty initial state", () => {
      expect(initQuizState()).toEqual({ index: 0, selected: null, answers: [], phase: "question" });
    });
  });

  describe("#quizReducer", () => {
    describe("given action 'select' before submit", () => {
      it("records the selected letter", () => {
        const s = quizReducer(initQuizState(), { type: "select", letter: "b" });
        expect(s.selected).toBe("b");
      });
    });

    describe("given action 'select' after submit (answered phase)", () => {
      it("is ignored", () => {
        let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        const before = { ...s };
        s = quizReducer(s, { type: "select", letter: "a" });
        expect(s).toEqual(before);
      });
    });

    describe("given action 'submit' with a selection", () => {
      it("records correct answer", () => {
        let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        expect(s).toEqual({ ...initQuizState(), selected: "b", phase: "answered", answers: [{ questionId: "1.1", correct: true, selected: "b" }] });
      });

      it("records wrong answer", () => {
        let s = quizReducer(initQuizState(), { type: "select", letter: "a" });
        s = quizReducer(s, { type: "submit", question: q });
        expect(s.answers).toEqual([{ questionId: "1.1", correct: false, selected: "a" }]);
      });
    });

    describe("given action 'submit' without selection", () => {
      it("is ignored", () => {
        const s = quizReducer(initQuizState(), { type: "submit", question: q });
        expect(s).toEqual(initQuizState());
      });
    });

    describe("given action 'next' from answered phase", () => {
      it("advances index and resets selection", () => {
        let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        s = quizReducer(s, { type: "next" });
        expect(s).toEqual({ index: 1, selected: null, answers: [{ questionId: "1.1", correct: true, selected: "b" }], phase: "question" });
      });
    });

    describe("given action 'next' before submit", () => {
      it("is ignored", () => {
        const s = quizReducer(initQuizState(), { type: "next" });
        expect(s.index).toBe(0);
      });
    });

    describe("given action 'done' from answered phase", () => {
      it("transitions to done", () => {
        let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        expect(quizReducer(s, { type: "done" }).phase).toBe("done");
      });
    });

    describe("given action 'done' from question phase", () => {
      it("is ignored", () => {
        expect(quizReducer(initQuizState(), { type: "done" }).phase).toBe("question");
      });
    });

    describe("given action 'reset'", () => {
      it("clears all state back to initial", () => {
        let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        s = quizReducer(s, { type: "next" });
        s = quizReducer(s, { type: "reset" });
        expect(s).toEqual(initQuizState());
      });
    });

    describe("given a multi-question flow", () => {
      it("records answers for each question and ends in done", () => {
        let s = initQuizState();
        // Q1: correct
        s = quizReducer(s, { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        expect(s.answers).toHaveLength(1);
        // advance
        s = quizReducer(s, { type: "next" });
        expect(s.index).toBe(1);
        // Q2: wrong
        s = quizReducer(s, { type: "select", letter: "a" });
        s = quizReducer(s, { type: "submit", question: q2 });
        expect(s.answers).toHaveLength(2);
        // done
        s = quizReducer(s, { type: "done" });
        expect(s).toEqual({ index: 1, selected: "a", answers: [{ questionId: "1.1", correct: true, selected: "b" }, { questionId: "1.2", correct: false, selected: "a" }], phase: "done" });
      });
    });

    describe("given two correct answers", () => {
      it("score computes to 2", () => {
        let s = initQuizState();
        s = quizReducer(s, { type: "select", letter: "b" });
        s = quizReducer(s, { type: "submit", question: q });
        s = quizReducer(s, { type: "next" });
        s = quizReducer(s, { type: "select", letter: "c" });
        s = quizReducer(s, { type: "submit", question: q2 });
        s = quizReducer(s, { type: "done" });
        expect(s.answers.filter((a) => a.correct)).toHaveLength(2);
      });
    });
  });

  describe("#isCorrect", () => {
    describe("given correct letter", () => {
      it("returns true", () => {
        expect(isCorrect(q, "b")).toBe(true);
      });
    });

    describe("given correct letter in uppercase", () => {
      it("returns true (case-insensitive)", () => {
        expect(isCorrect(q, "B")).toBe(true);
      });
    });

    describe("given wrong letter", () => {
      it("returns false", () => {
        expect(isCorrect(q, "a")).toBe(false);
      });
    });

    describe("given null selection", () => {
      it("returns false", () => {
        expect(isCorrect(q, null)).toBe(false);
      });
    });

    describe("given empty string selection", () => {
      it("returns false", () => {
        expect(isCorrect(q, "")).toBe(false);
      });
    });

    describe("given answer with leading/trailing whitespace", () => {
      it("trims before comparing", () => {
        const qWithSpaces: QuizQuestionLike = { ...q, answer: "  b  " };
        expect(isCorrect(qWithSpaces, "b")).toBe(true);
      });
    });
  });
});
