import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { loadQuiz } from "../api";
import QuizBottomNav from "../components/quiz/QuizBottomNav";
import QuizClozeInput from "../components/quiz/QuizClozeInput";
import QuizCompletionView from "../components/quiz/QuizCompletionView";
import QuizExplanation from "../components/quiz/QuizExplanation";
import QuizMCQGrid from "../components/quiz/QuizMCQGrid";
import QuizProgressBar from "../components/quiz/QuizProgressBar";
import { useQuizKeyboard } from "../hooks/useQuizKeyboard";
import { useQuizStore } from "../stores/quizStore";

interface Props {
  courseId: string;
  moduleId: string;
  onBackToLesson?: () => void;
  onNextChapter?: () => void;
  onBackToDashboard?: () => void;
}

export default function QuizSection({
  courseId,
  moduleId,
  onBackToLesson,
  onNextChapter,
  onBackToDashboard,
}: Props) {
  const { t } = useTranslation();
  const status = useQuizStore((s) => s.status);
  const questions = useQuizStore((s) => s.questions);
  const currentIndex = useQuizStore((s) => s.currentIndex);
  const selectedAnswers = useQuizStore((s) => s.selectedAnswers);
  const score = useQuizStore((s) => s.score);
  const setQuestions = useQuizStore((s) => s.setQuestions);
  const loadFailed = useQuizStore((s) => s.loadFailed);
  const retry = useQuizStore((s) => s.retry);

  useQuizKeyboard();

  useEffect(() => {
    useQuizStore.getState().reset();
    loadQuiz(courseId, moduleId)
      .then((qs) => setQuestions(qs))
      .catch(() => loadFailed());
  }, [courseId, moduleId, setQuestions, loadFailed]);

  const handleRetry = useCallback(() => {
    retry();
  }, [retry]);

  if (status === "loading") {
    return (
      <div className="p-8 text-center text-gray-400">
        {t("quiz.loadingQuiz")}
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-400">{t("quiz.noQuestions")}</p>
      </div>
    );
  }

  if (status === "completed") {
    const questionResults = questions.map((q) => ({
      question: q,
      isCorrect: selectedAnswers[q.id] === q.answer,
      userAnswer: selectedAnswers[q.id],
    }));

    return (
      <QuizCompletionView
        score={score}
        total={questions.length}
        questionResults={questionResults}
        onRetry={handleRetry}
        onBackToLesson={onBackToLesson}
        onNextChapter={onNextChapter}
        onBackToDashboard={onBackToDashboard}
      />
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <QuizProgressBar />
      <div className="flex items-center justify-end mb-4">
        <span className="text-sm text-gray-400">
          {t("quiz.questionOf", {
            current: currentIndex + 1,
            total: questions.length,
          })}
        </span>
      </div>
      <div className="bg-gray-800 rounded-xl p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs bg-indigo-600 px-2 py-0.5 rounded">
            Q{currentIndex + 1}
          </span>
          <span className="text-xs text-gray-400">
            {t("quiz.difficulty", {
              level: questions[currentIndex]?.difficulty,
            })}
          </span>
        </div>
        <h2 className="text-lg font-medium mb-6">
          {questions[currentIndex]?.question}
        </h2>

        <QuizMCQGrid />
        <QuizClozeInput />
        <QuizExplanation />
      </div>

      <QuizBottomNav />
    </div>
  );
}
