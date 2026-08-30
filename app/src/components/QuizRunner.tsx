"use client";

import { useEffect, useReducer, useRef } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contentClient } from "@/lib/content/client";
import { initQuizState, isCorrect, quizReducer, type QuizQuestionLike } from "@/lib/quiz-engine";
import { db, progressKey, type QuizAttemptRecord, type SrsCardRecord, type StudySessionRecord } from "@/lib/db";
import { newCardRecordFields, reviewBinary } from "@/lib/srs";
import { QuizResults } from "@/components/QuizResults";

export function QuizRunner({
  courseId,
  moduleSlug,
  quizType,
  quizId,
}: {
  courseId: string;
  moduleSlug: string;
  quizType: "mcq" | "cloze" | "cumulative";
  quizId: string | null;
}) {
  const { t } = useTranslation();
  const key = ["quiz", courseId, moduleSlug, quizId] as const;
  const { data: questions, isLoading } = useQuery({
    queryKey: key,
    queryFn: async (): Promise<QuizQuestionLike[]> => {
      if (quizType === "cumulative") {
        const all = await contentClient.cumulative(courseId);
        return all.find((q) => q.id === quizId)?.questions ?? [];
      }
      return contentClient.quiz(courseId, moduleSlug);
    },
  });

  const [state, dispatch] = useReducer(quizReducer, undefined, initQuizState);
  const startedAt = useRef(Date.now());
  const saved = useRef(false);

  useEffect(() => {
    if (questions) startedAt.current = Date.now();
  }, [questions]);

  // persist attempt + update SRS cards once the quiz completes
  useEffect(() => {
    if (!questions || state.phase !== "done" || saved.current) return;
    saved.current = true;
    persistAttempt(questions, state.answers, courseId, moduleSlug, quizType, quizId, Math.round((Date.now() - startedAt.current) / 1000));
  }, [state.phase, questions, courseId, moduleSlug, quizType, quizId, state.answers]);

  if (isLoading) return <div className="py-20 text-center text-[14px] text-muted">{t("quiz.loading")}</div>;
  if (!questions || questions.length === 0)
    return (
      <div className="py-20 text-center text-[14px] text-muted">
        {t("quiz.noQuestions")}
        <div className="mt-4"><Link href={`/course/${courseId}`} className="text-accent underline underline-offset-4">{t("quiz.backToCourse")}</Link></div>
      </div>
    );

  if (state.phase === "done") {
    const score = state.answers.filter((a) => a.correct).length;
    return (
      <QuizResults
        courseId={courseId}
        questions={questions}
        answers={state.answers}
        score={score}
        onRetry={() => {
          saved.current = false;
          startedAt.current = Date.now();
          dispatch({ type: "reset" });
        }}
      />
    );
  }

  const q = questions[state.index];
  const answered = state.phase === "answered";
  const correct = isCorrect(q, state.selected);

  const finish = () => {
    // move to done by setting phase via a final 'next' after last question:
    // handled by QuizResults dispatch below
  };
  void finish;

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-8 flex items-center justify-between">
        <Link href={`/course/${courseId}/${moduleSlug}`} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
          <ArrowLeft size={15} /> {t("quiz.exitQuiz")}
        </Link>
        <div className="text-[12.5px] tabular-nums text-muted">
          {state.index + 1} / {questions.length}
        </div>
      </header>

      <div className="mb-6 h-1 overflow-hidden rounded-full bg-elev">
        <div className="h-full bg-accent transition-all" style={{ width: `${(state.index / questions.length) * 100}%` }} />
      </div>

      <h1 className="mb-6 text-[19px] leading-relaxed font-semibold">{q.question}</h1>

      <div className="space-y-2.5">
        {Object.entries(q.options).map(([letter, text]) => {
          const isSelected = state.selected === letter;
          const isAnswer = letter === q.answer.toLowerCase().trim();
          let cls = "border-line bg-elev hover:bg-hover";
          if (answered) {
            if (isAnswer) cls = "border-emerald-600/60 bg-emerald-600/10";
            else if (isSelected) cls = "border-red-500/60 bg-red-500/10";
            else cls = "border-line opacity-50";
          } else if (isSelected) {
            cls = "border-accent bg-accent/10";
          }
          return (
            <button
              key={letter}
              disabled={answered}
              onClick={() => dispatch({ type: "select", letter })}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left text-[14.5px] transition-colors ${cls}`}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line text-[12px] font-semibold uppercase">
                {letter}
              </span>
              <span className="flex-1">{text}</span>
              {answered && isAnswer && <Check size={17} className="mt-0.5 shrink-0 text-emerald-500" />}
              {answered && isSelected && !isAnswer && <X size={17} className="mt-0.5 shrink-0 text-red-500" />}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-5 rounded-xl border border-line bg-elev p-4">
          <div className={`text-[13.5px] font-semibold ${correct ? "text-emerald-500" : "text-red-400"}`}>
            {correct ? t("quiz.correct") : t("quiz.incorrect")}
          </div>
          {q.explanation && <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{q.explanation}</p>}
          <button
            onClick={() => {
              if (state.index + 1 >= questions.length) dispatch({ type: "done" });
              else dispatch({ type: "next" });
            }}
            className="mt-4 w-full rounded-full bg-accent py-2.5 text-[14px] font-semibold text-accent-fg transition-transform active:scale-[0.98]"
          >
            {state.index + 1 >= questions.length ? t("quiz.seeResults") : t("quiz.nextQuestion")}
          </button>
        </div>
      )}

      {!answered && (
        <button
          disabled={!state.selected}
          onClick={() => dispatch({ type: "submit", question: q })}
          className="mt-6 w-full rounded-full bg-accent py-3 text-[14.5px] font-semibold text-accent-fg transition-all disabled:opacity-40 enabled:active:scale-[0.98]"
        >
          {t("quiz.checkAnswer")}
        </button>
      )}
    </div>
  );
}

async function persistAttempt(
  questions: QuizQuestionLike[],
  answers: { questionId: string; correct: boolean; selected: string }[],
  courseId: string,
  moduleSlug: string,
  quizType: "mcq" | "cloze" | "cumulative",
  quizId: string | null,
  durationSeconds: number,
) {
  const now = new Date().toISOString();
  const realAnswers = answers;
  const attempt: QuizAttemptRecord = {
    id: crypto.randomUUID(),
    courseId,
    moduleId: moduleSlug,
    quizType,
    quizId,
    score: realAnswers.filter((a) => a.correct).length,
    total: realAnswers.length,
    durationSeconds,
    answers: realAnswers,
    createdAt: now,
    updatedAt: now,
  };
  await db.quizAttempts.put(attempt);

  const session: StudySessionRecord = {
    id: crypto.randomUUID(),
    courseId,
    moduleId: moduleSlug,
    type: "quiz",
    startedAt: new Date(Date.now() - durationSeconds * 1000).toISOString(),
    durationSeconds,
    score: attempt.score,
    total: attempt.total,
    updatedAt: now,
  };
  await db.studySessions.add(session);

  // FSRS: every question becomes/updates a card; grade = outcome
  for (const a of realAnswers) {
    const q = questions.find((qq) => qq.id === a.questionId);
    if (!q) continue;
    const cardId = `${courseId}:${moduleSlug}:${q.id}`;
    const existing = await db.srsCards.get(cardId);
    const baseFields = newCardRecordFields();
    const rec: SrsCardRecord = existing ?? {
      id: cardId,
      courseId,
      moduleId: moduleSlug,
      questionId: q.id,
      kind: "quiz",
      front: q.question,
      back: `${q.answer.toUpperCase()}. ${q.options[q.answer.toLowerCase().trim()] ?? ""}`,
      explanation: q.explanation,
      ...baseFields,
      starred: false,
      createdAt: now,
      updatedAt: now,
    };
    const updated = { ...rec, ...reviewBinary(rec, a.correct, new Date()), updatedAt: now };
    await db.srsCards.put(updated);
  }
}
