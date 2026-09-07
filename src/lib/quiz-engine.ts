"use client";

export interface QuizQuestionLike {
  id: string;
  type?: "mcq" | "tf" | "cloze";
  question: string;
  options?: Record<string, string>;
  answer: string;
  explanation: string;
}

export interface QuizAnswer {
  questionId: string;
  correct: boolean;
  selected: string;
}

export type QuizPhase = "question" | "answered" | "done";

export interface QuizState {
  index: number;
  selected: string | null;
  answers: QuizAnswer[];
  phase: QuizPhase;
}

export type QuizAction =
  | { type: "select"; letter: string }
  | { type: "submit"; question: QuizQuestionLike }
  | { type: "next" }
  | { type: "done" }
  | { type: "reset" };

export function initQuizState(): QuizState {
  return { index: 0, selected: null, answers: [], phase: "question" };
}

export function isCorrect(q: QuizQuestionLike, selected: string | null): boolean {
  if (!selected) return false;
  if (q.type === "cloze") {
    return selected.trim().toLowerCase() === q.answer.toLowerCase().trim();
  }
  return selected.toLowerCase() === q.answer.toLowerCase().trim();
}

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case "select":
      return state.phase === "question" ? { ...state, selected: action.letter } : state;
    case "submit": {
      if (state.phase !== "question" || !state.selected) return state;
      return {
        ...state,
        phase: "answered",
        answers: [...state.answers, { questionId: action.question.id, correct: isCorrect(action.question, state.selected), selected: state.selected }],
      };
    }
    case "next": {
      if (state.phase !== "answered") return state;
      return { ...state, index: state.index + 1, selected: null, phase: "question" };
    }
    case "done":
      return state.phase === "answered" ? { ...state, phase: "done" } : state;
    case "reset":
      return initQuizState();
  }
}
