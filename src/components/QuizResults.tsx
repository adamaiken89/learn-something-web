"use client";

import Link from "next/link";
import { Check, RotateCcw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { QuizAnswer } from "@/lib/quiz-engine";
import type { QuizQuestionLike } from "@/lib/quiz-engine";

export function QuizResults({
  courseId,
  moduleSlug,
  questions,
  answers,
  score,
  onRetry,
}: {
  courseId: string;
  moduleSlug?: string;
  questions: QuizQuestionLike[];
  answers: QuizAnswer[];
  score: number;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const pct = answers.length ? Math.round((score / answers.length) * 100) : 0;
  const wrong = questions.filter((q) => {
    const a = answers.find((x) => x.questionId === q.id);
    return a && !a.correct;
  });

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-line bg-elev p-8 text-center">
        <div className="text-[40px] font-bold tabular-nums">{pct}%</div>
        <div className="mt-1 text-[14px] text-muted">
          {t("quiz.scoreLine", { score, total: answers.length })}
        </div>
        <p className="mt-3 text-[13.5px] text-muted">
          {pct >= 80 ? t("quiz.strongRecall") : pct >= 50 ? t("quiz.shakySpots") : t("quiz.addedToDeck")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={onRetry}
            className="flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-[13.5px] font-medium transition-colors hover:bg-hover"
          >
            <RotateCcw size={15} /> {t("quiz.retry")}
          </button>
          <Link
            href={moduleSlug ? `/course/${courseId}/${moduleSlug}` : `/course/${courseId}`}
            className="rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-accent-fg"
          >
            {moduleSlug ? t("quiz.backToLesson") : t("quiz.backToCourse")}
          </Link>
          <Link
            href={`/review/${courseId}`}
            className="rounded-full border border-line px-5 py-2.5 text-[13.5px] font-medium transition-colors hover:bg-hover"
          >
            {t("quiz.reviewCards")}
          </Link>
        </div>
      </div>

      {wrong.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[15px] font-semibold">{t("quiz.reviewYourMisses")}</h2>
          <div className="space-y-3">
            {wrong.map((q) => (
              <div key={q.id} className="rounded-xl border border-line bg-elev p-4">
                <div className="flex items-start gap-2.5">
                  <X size={16} className="mt-1 shrink-0 text-red-400" />
                  <div>
                    <div className="text-[14px] font-medium">{q.question}</div>
                    <div className="mt-2 flex items-start gap-2 text-[13.5px] text-muted">
                      <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                      <span>
                        <span className="font-semibold uppercase text-emerald-500">{q.answer}</span>{" "}
                        {q.type === "cloze" ? "" : q.options?.[q.answer.toLowerCase().trim()]}
                      </span>
                    </div>
                    {q.explanation && <p className="mt-2 text-[13px] leading-relaxed text-muted">{q.explanation}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
