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

describe("quiz engine", () => {
  it("starts empty", () => {
    expect(initQuizState()).toEqual({ index: 0, selected: null, answers: [], phase: "question" });
  });

  it("records a correct answer on submit", () => {
    let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
    s = quizReducer(s, { type: "submit", question: q });
    expect(s.phase).toBe("answered");
    expect(s.answers).toEqual([{ questionId: "1.1", correct: true, selected: "b" }]);
  });

  it("records a wrong answer with the selected letter", () => {
    let s = quizReducer(initQuizState(), { type: "select", letter: "a" });
    s = quizReducer(s, { type: "submit", question: q });
    expect(s.answers[0]).toMatchObject({ correct: false, selected: "a" });
  });

  it("advances only after submit and resets selection", () => {
    let s = quizReducer(initQuizState(), { type: "next" });
    expect(s.index).toBe(0); // ignored before submit
    s = quizReducer(initQuizState(), { type: "select", letter: "b" });
    s = quizReducer(s, { type: "submit", question: q });
    s = quizReducer(s, { type: "next" });
    expect(s).toMatchObject({ index: 1, selected: null, phase: "question" });
  });

  it("only reaches done from answered phase", () => {
    expect(quizReducer(initQuizState(), { type: "done" }).phase).toBe("question");
    let s = quizReducer(initQuizState(), { type: "select", letter: "b" });
    s = quizReducer(s, { type: "submit", question: q });
    expect(quizReducer(s, { type: "done" }).phase).toBe("done");
    const fresh = quizReducer(quizReducer(s, { type: "done" }), { type: "reset" });
    expect(fresh).toEqual(initQuizState());
  });

  it("compares answers case-insensitively", () => {
    expect(isCorrect(q, "B")).toBe(true);
    expect(isCorrect(q, "a")).toBe(false);
    expect(isCorrect(q, null)).toBe(false);
  });
});
