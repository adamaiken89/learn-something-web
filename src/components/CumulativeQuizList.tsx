"use client";

import Link from "next/link";
import { Layers } from "lucide-react";
import { useTranslation } from "react-i18next";

export function CumulativeQuizList({ courseId, quizzes }: {
  courseId: string;
  quizzes: Array<{ id: string; title: string; fromModule: string; toModule: string; questionCount: number }>;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-8">
      <h2 className="mb-3 text-[15px] font-semibold">{t("lesson.milestoneQuizzes")}</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {quizzes.map((q) => (
          <Link
            key={q.id}
            href={`/course/${courseId}/cumulative/${q.id}`}
            className="flex items-center gap-3 rounded-xl border border-line bg-elev px-4 py-3 transition-colors hover:bg-hover"
          >
            <Layers size={17} className="shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium">{q.title}</div>
              <div className="text-[12px] text-faint">{q.fromModule}–{q.toModule} · {q.questionCount} {t("lesson.questions")}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
